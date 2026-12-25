---
name: contracts
description: Defines how compiler services are written and what their statements must prove.
---

# Compiler contracts

Answer the applicable clauses in [clauses.md](clauses.md) and, for declaration orchestration services, [orchestration.md](orchestration.md) before writing or changing a compiler service.

## Services

A service is the function behind a query, archive codec, recording adapter or compilation pass that this package owns, exported from its own file in `src/services/` with explicit inputs. Keep declaration orchestration services in a separate claim in `evidence.config.ts` from infrastructure services that own recording or binary archives.

## Statements

Each selected service function has a statement below `predicate/` with one `##` section for each clause its claim references. End a section with `- satisfied: true` only when the compiler-owned call path keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Prove the compiler's own boundaries, isolation, caching, demand gating, serialization and wiring. Cite the contracts of downstream implementation packages for domain algorithms instead of re-proving them here.

Repair the source, never the wording. `pnpm evidence` lists every open section but cannot detect a `true` that the source contradicts.
