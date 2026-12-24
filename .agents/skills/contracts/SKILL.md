---
name: contracts
description: Defines what every service of the engine and the compiler must prove.
---

# Contracts

A contract is a list of clauses that a function must keep, each checked against its source. The [clauses](clauses.md) here bind `compiler`, `kinematics`, `physics`, `film` and `geometry`. A package's own `contracts` skill adds what holds only there.

Answer the clauses before writing a service, and again after changing anything it reaches.

A service is the function behind a query that a package installs in the compiler. Export it from its own file in `src/services/`. Keep its helpers in `src/internal/`.

## Verdict

Each service has a statement below its package's `predicate/` with one `##` section for each clause. So does each public function, unless the package's own skill exempts it. Compare the section with the source, including every helper, type and shared table the function reaches, also in other packages. Then end it with exactly one of these lines:

```md
- satisfied: true
- satisfied: false
```

- Write `true` only when the source keeps the whole clause, including what the section does not mention.
- Write `false` when any part of the clause is broken or unproven. Before the line, name the part, its place in the source and the repair.

Repair a `false` in the source, then write the section again. Never reach `true` by rewording the section or narrowing the clause.

`pnpm evidence` lists every section whose line is missing, malformed or `false`. It cannot detect a `true` that the source contradicts. Change such a line to `false`.
