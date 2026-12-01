# Instruction writing

Apply the [writing rules](../documentation/SKILL.md).

## Task instructions

State the deliverable, recipient, acceptance checks, choices reserved for the user and delegated decisions to report, each only where the agent cannot infer it.

Describe only project-specific rules the code cannot show. Give a reason or example only when it resolves ambiguity. Prescribe a method only when it prevents a known failure.

When a task has optional routes, state the default first and give each route its enabling condition. For each creation step, state only the output and owned decisions the agent cannot infer. Link to the contracts that check it.

## Contracts and checks

Put rules that every Evidence-selected declaration, document or record must meet in the responsible [contract](../contracts/SKILL.md) item.

Give each statement one checkable assertion with its exceptions. Say whether failure lists are exhaustive. Where both matter, judge omission and excess together.

Group judgments that share the task, respondent, proof and repair owner. Give the overall outcome its own item. Record the support and limits of new quality claims before adopting them.

Use a hook or executable check for universal rules where practical. Update the check and its instructions together. Reuse tested helpers for repeated deterministic work. Link the command from the relevant resource and draw examples from its existing callers.

## Model configuration

Keep model, effort and tools in run configuration. Consult the [GPT-6.2 prompting guide](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.2-astra#prompting-best-practices) for model-dependent changes.
