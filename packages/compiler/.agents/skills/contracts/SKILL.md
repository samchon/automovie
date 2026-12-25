---
name: contracts
description: Defines how compiler SDK entry points and services are written and what their statements must prove.
---

# Compiler contracts

Answer the [clauses](clauses.md) before writing or changing a compiler SDK entry point or service.

## Services and facades

Every public SDK facade at `src/*.ts` and every service under `src/services/` carries explicit inputs and is covered by directory globs in `evidence.config.ts`.

## Statements

Each selected function has a statement below `predicate/` with one `##` section for each clause in `clauses.md`. End a section with `- satisfied: true` only when the compiler-owned call path keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Prove the compiler's own boundaries, isolation, caching, demand gating, serialization and wiring. Cite the contracts of downstream implementation packages for domain algorithms instead of re-proving them here.

Repair the source, never the wording. `pnpm evidence` lists every open section but cannot detect a `true` that the source contradicts.
