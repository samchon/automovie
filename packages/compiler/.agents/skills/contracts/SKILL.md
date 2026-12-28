---
name: contracts
description: Defines how compiler SDK entry points and services are written and what the statements of any package must prove.
---

# Compiler contracts

Answer the [clauses](clauses.md) before writing or changing a compiler SDK entry point or service.

## Services and facades

Give every public SDK facade at `src/*.ts` and every service under `src/services/` explicit inputs, and select it by a directory glob in `evidence.config.ts`.

## Statements

Write a statement below `predicate/` for each function the package's `evidence.config.ts` selects, with one `##` section for each clause in `clauses.md`. End a section with `- satisfied: true` only when the source it reaches keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Repair the source, never the wording. `pnpm evidence` fails while a section is open and prints findings up to the `report.limit` of `evidence.config.ts`, the rest with `--page`. It cannot detect a `true` that the source contradicts.

## What a compiler statement proves

Judge the call path that the compiler owns. Prove its boundaries, isolation, caching, demand gating, serialization and wiring. Cite the contracts of the implementation packages for domain algorithms instead of proving them again.
