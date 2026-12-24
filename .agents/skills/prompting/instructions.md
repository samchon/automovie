# Instructions

Apply the [writing rules](documentation.md).

Change `AGENTS.md` or a skill only on the user's explicit order; otherwise propose the change.

## What belongs in a skill

Keep a sentence in `AGENTS.md` or a skill only if it passes all three tests:

1. It is the field's standard practice or a recorded decision.
   - Record a project decision only in the place the project's own instructions name for it.
   - A policy the user chose for how agents work, such as a team size, an interval, an authorization, push or commit rule, or a language or naming ban, is a recorded decision wherever it lives.
   - Never delete a recorded decision because it is a fixed number or reads like a preference.
2. It holds for every task of its kind, not for one session, campaign or incident.
3. It states what to do or check.
   - Delete a description of the current implementation, such as a constant or formula in the code, an API call order, a revision hash or a folder listing. Never update it to match the code.

When shortening, keep every rule that passes, unless its [owner](structure.md#rule-ownership) or an executable check holds it or the [content rules](documentation.md#content) exclude it.

## Task instructions

- Give the deliverable, recipient, acceptance checks, choices reserved for the user and delegated decisions to report.
- State the default route first, then each optional route with the condition for taking it.
- For each step that creates something, state its output and the decisions it owns, and link to the checks that verify it.
- Prescribe a method only when it prevents a known failure.

## Quality checks

- State each check as one verifiable assertion with its exceptions.
- Say whether a list of failures is exhaustive.
- When an item can fail by omission and by excess, judge both together.
- When a program can decide a universal rule, enforce it by extending an existing hook or executable check. Update the check with its instructions.
- Add a new gate, approval file, hook or CI job only on the user's order.

## Model configuration

- Keep model, effort and tool settings in run configuration, never in skills or task instructions.
- Write instructions that stay valid across models and runtime updates.
