---
name: contracts
description: Defines how compiler SDK entry points and services are written and what the statements of any package must prove.
---

# Compiler contracts

Answer the [clauses](clauses.md) before writing or changing a compiler SDK entry point or service.

## Services and facades

Give every public SDK facade and service explicit inputs. Select public functions by directory glob in `evidence.config.ts`. Include installers and readers outside `src/services/`. Follow forwarded and generated behavior through its public entry point.

## Statements

Group statements by source below `predicate/`. Give each selected function and, in Film, each selected property a file-qualified H1 such as `# src/services/example.ts#example`. For an interface method, trace its actual consumer and exercise the callback there. Give each H2 in the local `clauses.md` its own section, such as `## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge`. A citation to the whole page cannot answer individual clauses.

Cite the source, the paths it reaches, the public tests and their observed results. End a section with `- satisfied: true` only when the whole clause holds. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Repair the source, never the wording. `pnpm evidence` prints findings up to the `report.limit` of `evidence.config.ts`, the rest with `--page`. Check the full counts. A passing graph cannot detect false prose, omitted exports outside the selection or changed requirements under an unchanged address. Recheck affected paths, callers and tests at the revision under review.

## Package work

Compiler, Geometry, Kinematics, Physics, Film and Render each answer the shared [work requirements](work.md) once under `# AGENTS.md` in their own `predicate/work.md`. Use one section per clause, beginning with `## @evidence .agents/skills/contracts/work.md#ownership-and-demand`. The reference root is the compiler package. Cover all paths and principles in these sections, including operations without their own function address. Keep the individual statements above as well.

## What a compiler statement proves

Judge the call path that the compiler owns. Prove its boundaries, isolation, caching, demand gating, serialization and wiring. Cite the contracts of the implementation packages for domain algorithms instead of proving them again.
