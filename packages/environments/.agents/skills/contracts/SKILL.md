---
name: contracts
description: Indexes API composition checks for the Environments evidence graph.
---

| Task | Page |
| --- | --- |
| Check a primitive | [Environment primitives](primitives.md) |
| Check a template | [Environment templates](templates.md) |

In the AutoMovie repository, mirror `src/<path>.ts` in `predicate/<path>.md` for functions selected by `evidence.config.ts`.

- Start each function's section with `# src/<path>.ts#symbol`. Answer the API composition clause once under `## @evidence .agents/skills/contracts/<page>.md#anchor`.
- Trace calls through aliases, helpers, registrations, callbacks and fallbacks. Report gaps.
- Never copy answers, add exclusions or change discovery to pass.
- Cite implementation paths, public unit cases and observed results.
- For a defect or missing proof, immediately give the counterexample or gap, cause, owner and repair. End with `- satisfied: false`.
- Use `- satisfied: true` only after source review, verification of all applicable controls and a passing full relevant unit run.

Recheck affected callers after edits.

Inspect every page of `pnpm evidence` with `--page`.
