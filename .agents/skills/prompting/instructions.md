# Instruction writing

Apply the [writing rules](documentation.md). An instruction also omits what its reader can infer from the request.

## Task instructions

Give the deliverable, recipient, acceptance checks, choices reserved for the user and the delegated decisions to report.

When a task has optional routes, state the default first and give each route its enabling condition. For each creation step, state its output and the decisions it owns. Link to the checks that verify it.

Prescribe a method only when it prevents a known failure. Reuse tested helpers for repeated deterministic work. Link a command from the resource that uses it, and draw its examples from existing callers.

## Quality checks

Give each statement one checkable assertion with its exceptions. Say whether a failure list is exhaustive. When an item can fail by omission and by excess, judge both together.

Group judgments that share the task, inputs and repair owner. Give the overall outcome its own item. Record the support and limits of a new quality claim before adopting it.

When a program can decide a universal rule, enforce it by extending an existing hook or executable check. Add a new gate, approval file, hook or CI job only on the user's order. Update the check with its instructions.

## Model configuration

Keep model, effort and tool settings in run configuration, never inside skills or task instructions. Write instructions that remain valid across models and runtime updates.
