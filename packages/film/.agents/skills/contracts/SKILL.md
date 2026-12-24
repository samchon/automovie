---
name: contracts
description: Defines what every film service must prove about its source.
---

# Film contracts

A contract is a list of clauses that a function must keep, each checked against its source. Answer the [clauses](clauses.md) before writing a service, and again after changing anything it reaches.

A service is the function behind a query that this package installs in the compiler, with every input explicit. Every domain algorithm, physical calculation, admission, selection, solve, sample and check of this package lies in one. Export it from its own file in `src/services/`. Keep its helpers in `src/internal/`.

## Verdict

Each service and each public function has a statement below `predicate/` with one `##` section for each clause. Compare the section with the source, including every helper, type and shared table the function reaches, also in other packages. Then end it with exactly one of these lines:

```md
- satisfied: true
- satisfied: false
```

- Write `true` only when the source keeps the whole clause, including what the section does not mention.
- Write `false` when any part of the clause is broken or unproven. Before the line, name the part, its place in the source and the repair.

Repair a `false` in the source, then write the section again. Never reach `true` by rewording the section or narrowing the clause.

When the package has an `evidence` script, `pnpm evidence` lists every section whose line is missing, malformed or `false`. It cannot detect a `true` that the source contradicts. Change such a line to `false`.
