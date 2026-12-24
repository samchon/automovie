# Instruction writing

Apply the [writing rules](documentation.md).

## What a skill holds

Change `AGENTS.md` or a skill only on the user's explicit order; otherwise propose the change.

Keep a sentence in `AGENTS.md` or a skill only if it passes all three tests:

1. It is the field's standard practice or a recorded decision. A project decision lives only in the place the project's own instructions name for it. A policy the user chose for how agents work, such as a team size, an interval, an authorization, push or commit rule, or a language or naming ban, is a recorded decision wherever it lives.
2. It holds for every task of its kind, not for one session, campaign or incident.
3. It states what to do or check.

A sentence that describes the current implementation, such as a constant the code holds, a revision hash, a formula the code implements, an API call order or a folder inventory the tree shows, fails the third test. Delete it and keep only the practice sentence. Never update it to match the code. A fixed number or wording that reads like a preference is no reason to delete a recorded decision.

## Task instructions

Give the deliverable, recipient, acceptance checks, choices reserved for the user and the delegated decisions to report.

When a task has optional routes, state the default first and give each route its enabling condition. For each creation step, state its output and the decisions it owns. Link to the checks that verify it.

Prescribe a method only when it prevents a known failure.

## Quality checks

Give each statement one checkable assertion with its exceptions. Say whether a failure list is exhaustive. When an item can fail by omission and by excess, judge both together.

When a program can decide a universal rule, enforce it by extending an existing hook or executable check. Add a new gate, approval file, hook or CI job only on the user's order. Update the check with its instructions.

## Model configuration

Keep model, effort and tool settings in run configuration, never inside skills or task instructions. Write instructions that remain valid across models and runtime updates.
