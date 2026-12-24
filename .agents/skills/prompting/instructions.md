# Instruction writing

Apply the [writing rules](documentation.md).

## Task instructions

Give the deliverable, recipient, acceptance checks, choices reserved for the user and the delegated decisions to report.

When a task has optional routes, state the default first and give each route its enabling condition. For each creation step, state its output and the decisions it owns. Link to the checks that verify it.

Prescribe a method only when it prevents a known failure.

## Quality checks

Give each statement one checkable assertion with its exceptions. Say whether a failure list is exhaustive. When an item can fail by omission and by excess, judge both together.

When a program can decide a universal rule, enforce it by extending an existing hook or executable check. Add a new gate, approval file, hook or CI job only on the user's order. Update the check with its instructions.

## Model configuration

Keep model, effort and tool settings in run configuration, never inside skills or task instructions. Write instructions that remain valid across models and runtime updates.
