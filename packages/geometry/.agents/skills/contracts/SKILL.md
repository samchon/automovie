---
name: contracts
description: Defines what every geometry service must prove about its source.
---

# Geometry contracts

Answer the [clauses](clauses.md) before writing a service, and again after changing anything it reaches. A service is the function behind a query that this package installs, with every input explicit. Every calculation, selection and check of this package lies in one, exported from its own file in `src/services/`.

## Verdict

Each service has a statement below `predicate/` with one `##` section for each clause. A public function that is no service needs none. End a section with `- satisfied: true` only when the source it reaches, also in other packages, keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Repair the source, then write the section again. Never reach `true` by rewording the section or narrowing the clause. `pnpm evidence` lists every open section but cannot detect a `true` that the source contradicts.
