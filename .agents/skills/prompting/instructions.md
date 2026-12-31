# Instructions

Apply the [writing rules](documentation.md).

Change `AGENTS.md` or a skill only on explicit user orders. Otherwise propose the change.

## What belongs in a skill

Write only concise directions to the agent in every skill, supporting guide and shared or installed page. Omit commentary, quotations, source notes, source tags, bibliographies, provenance and non-directive comments; preserve explicit no-edit protection directives. Keep required front matter, functional navigation, literal identifiers and essential syntax. Convert any operative requirement into a direct instruction.

Apply all three tests to each sentence in `AGENTS.md` or a skill.

1. Require standard practice in the field or a recorded decision.
   - Record project decisions only where project instructions specify.
   - Treat user policies on agent work as recorded decisions wherever stated. Preserve team sizes, intervals, authorizations, push and commit rules, and language or naming bans.
   - Never delete a recorded decision for being numeric or resembling a preference.
2. Keep only rules valid for every task of their kind. Exclude instructions specific to a session, campaign, incident, task list or fixture.
3. State what to do or check.
   - Remove descriptions of current implementations, including constants, formulas, API call order, revision hashes and folder listings.

When shortening, preserve every passing rule unless its [owner](structure.md#rule-ownership) already states it, an executable check enforces it or the content rules exclude it. Check that the same cases and counterexamples still lead to the same decisions.

## Task instructions

- Give the deliverable, recipient, acceptance checks, choices reserved for the user and delegated decisions to report.
- Give the default route first, then alternatives with their conditions.
- For each step producing an output, state that output and the decisions the step owns. Link the checks that verify it.
- Prescribe a method only when it prevents a known failure.

## Quality checks

- State each check as one verifiable assertion with its exceptions.
- Say whether a list of failures is exhaustive.
- Check omission and excess together when both can cause failure.
- When implementation is in scope, enforce machine-decidable universal rules in an existing hook or executable check. Update its instructions with it.
- Add a new gate, approval file, hook or CI job only on the user's order.

## Model configuration

- Keep model, effort and tool settings in run configuration, never in skills or task instructions.
- Write instructions that stay valid across models and runtime updates.
