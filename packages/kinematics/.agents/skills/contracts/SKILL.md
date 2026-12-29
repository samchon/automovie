---
name: contracts
description: Defines evidence for public Kinematics operations.
---

# Kinematics evidence

Answer the [Kinematics clauses](clauses.md) only in external Markdown. Mirror `src/<path>.ts` in `predicate/<path>.md`.

- Start a section with `# src/<path>.ts#symbol` for each function or method selected by `evidence.config.ts`.
- Answer each clause once under `## @evidence .agents/skills/contracts/clauses.md#anchor`.
- Never copy answers, exclude operations or narrow discovery to pass.

Trace public calls through aliases, helpers, registrations, callbacks and fallbacks. Report uncovered paths.

Cite implementation paths, public unit test cases and observed results.

End each answer with one status on its own line.

- For a defect, missed saving or missing proof, immediately give the counterexample or gap, cause, owner and remedy. End with `- satisfied: false`.
- Use `- satisfied: true` only after source review, verification of all applicable controls and a passing full relevant unit suite.

Recheck affected callers after edits.

Inspect every page of `pnpm evidence` with `--page`.
