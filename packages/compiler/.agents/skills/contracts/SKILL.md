---
name: contracts
description: Checks SDK operations and explains evidence statements.
---

# Compiler contracts

Apply both [clauses](clauses.md) to public services, facades, installers and readers. Give each explicit inputs.

## Statements

Trace public operations through helpers, aliases, bundles, inherited and proxy members, registrations and fallbacks. Test callbacks through consumers. Recheck changed paths and identify omissions.

In Compiler and the engines, write one JSDoc tag per clause. Use `@evidence .agents/skills/contracts/clauses.md#ownership-and-demand` and `@evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency`. Cite the implementation, public test and observed result. For work bounds, give the failing control and passing revision and run. End with `(satisfied: true)` only when fully proven. Otherwise locate the gap, name the repair and use `(satisfied: false)`.

Where `evidenceFiles` is configured, group statements by source under file-qualified H1s such as `# src/services/example.ts#example`. Give each clause a separate `## @evidence` section with its address, reason and final `- satisfied: true` or `- satisfied: false` under the same standard.

Read all pages of `pnpm evidence` with `--page`. Verify claims against current source and tests. Fix the implementation.
