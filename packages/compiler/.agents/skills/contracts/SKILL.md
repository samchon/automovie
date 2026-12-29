---
name: contracts
description: Lists the compiler evidence graph clause for API composition.
---

# Compiler evidence

During implementation, write one JSDoc `@evidence` tag per [clause](clauses.md) for each operation selected by `evidence.config.ts`. Cite its path and anchor.

- Trace public calls through aliases, helpers, registrations, callbacks and fallbacks.
- Report uncovered entries.
- Cite implementation paths, public unit test cases and observed results.
- Never copy answers, add exclusions or change discovery to pass.
- For a defect or missing proof, immediately name the counterexample or gap, cause, owner and repair. End with `(satisfied: false)`.
- Use `(satisfied: true)` only after source review, verification of all applicable controls and a passing full relevant unit run.
- Recheck affected callers after edits.
- Inspect every page of `pnpm evidence` with `--page`.
