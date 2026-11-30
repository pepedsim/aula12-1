// ============================================================================
// AULA 13 - PROGRAMAÇÃO BACK-END I: INTEGRAÇÃO EXPRESS + SUPABASE
// Estacionamento Rotativo (Tickets) - CRUD Completo (GET, POST, PUT, PATCH, DELETE)
// ============================================================================

const express = require('express');
const cors = require('cors');
const supabase = require('./supabaseClient');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares essenciais para interpretar JSON no req.body
app.use(cors());
app.use(express.json());

// ----------------------------------------------------------------------------
// [R] READ - Listar todos os tickets do estacionamento
// ----------------------------------------------------------------------------
app.get('/api/tickets', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .order('id', { ascending: true });

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao buscar tickets.' });
  }
});

// ----------------------------------------------------------------------------
// [C] CREATE - Registrar a entrada de um veículo (Gerar novo ticket)
// ----------------------------------------------------------------------------
app.post('/api/tickets', async (req, res) => {
  try {
    const { placa, vaga_numero, valor_pago, finalizado } = req.body;

    if (!placa || vaga_numero === undefined) {
      return res.status(400).json({
        erro: 'Campos obrigatórios na entrada: placa e vaga_numero.'
      });
    }

    const { data, error } = await supabase
      .from('tickets')
      .insert([{
        placa,
        vaga_numero,
        valor_pago: valor_pago !== undefined ? valor_pago : 0.00,
        finalizado: finalizado !== undefined ? finalizado : false
      }])
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(201).json({
      mensagem: 'Ticket gerado com sucesso!',
      ticket: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao gerar ticket.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE TOTAL (PUT) - Substitui todos os dados do ticket pelo ID
// ----------------------------------------------------------------------------
app.put('/api/tickets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { placa, vaga_numero, valor_pago, finalizado } = req.body;

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID informado na URL deve ser numérico.' });
    }
    if (!placa || vaga_numero === undefined || valor_pago === undefined || finalizado === undefined) {
      return res.status(400).json({
        erro: 'No método PUT, envie todos os campos: placa, vaga_numero, valor_pago e finalizado.'
      });
    }

    const { data, error } = await supabase
      .from('tickets')
      .update({
        placa,
        vaga_numero,
        valor_pago,
        finalizado
      })
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    if (data.length === 0) {
      return res.status(404).json({
        erro: `Ticket com ID ${id} não encontrado para atualização!`
      });
    }

    return res.status(200).json({
      mensagem: 'Ticket atualizado por completo (PUT)!',
      ticket: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE PARCIAL (PATCH) - Saída do veículo (valor_pago e finalizado)
// Teste: PATCH /api/tickets/1 -> { "valor_pago": 18.00, "finalizado": true }
// ----------------------------------------------------------------------------
app.patch('/api/tickets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const camposParaAtualizar = req.body;

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }
    if (!camposParaAtualizar || Object.keys(camposParaAtualizar).length === 0) {
      return res.status(400).json({ erro: 'Envie ao menos um campo no corpo da requisição.' });
    }

    const { data, error } = await supabase
      .from('tickets')
      .update(camposParaAtualizar)
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    if (data.length === 0) {
      return res.status(404).json({ erro: `Ticket ID ${id} não encontrado.` });
    }

    return res.status(200).json({
      mensagem: 'Saída registrada / ticket atualizado com sucesso (PATCH)!',
      ticket: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [D] DELETE CIRÚRGICO - Apagar ticket de teste da calibração da cancela
// Teste: DELETE /api/tickets/3
// ----------------------------------------------------------------------------
app.delete('/api/tickets/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID deve ser um número válido.' });
    }

    const { data, error } = await supabase
      .from('tickets')
      .delete()
      .eq('id', id) // SEM ISSO, APAGARIA A TABELA INTEIRA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    if (data.length === 0) {
      return res.status(404).json({
        erro: `Ticket com ID ${id} não encontrado para exclusão!`
      });
    }

    return res.status(200).json({
      mensagem: 'Ticket excluído permanentemente com sucesso!',
      ticket_apagado: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao excluir ticket.' });
  }
});

// ----------------------------------------------------------------------------
// [BÔNUS] FINALIZAR TICKET RAPIDAMENTE (Equivalente ao Soft Delete da aula)
// ----------------------------------------------------------------------------
app.patch('/api/tickets/:id/finalizar', async (req, res) => {
  try {
    const { id } = req.params;
    const { valor_pago } = req.body;

    if (valor_pago === undefined) {
      return res.status(400).json({ erro: 'Informe o valor_pago para finalizar o ticket.' });
    }

    const { data, error } = await supabase
      .from('tickets')
      .update({ valor_pago, finalizado: true })
      .eq('id', id)
      .select();

    if (error) return res.status(400).json({ erro: error.message });
    if (data.length === 0) return res.status(404).json({ erro: 'Ticket não encontrado.' });

    return res.status(200).json({
      mensagem: 'Ticket finalizado com sucesso!',
      ticket: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno ao finalizar ticket.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});