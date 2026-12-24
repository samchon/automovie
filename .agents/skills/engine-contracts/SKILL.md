---
name: engine-contracts
description: Defines what every service of the engine and the compiler must prove.
---

# Engine contracts

Answer the [clauses](clauses.md) before writing a service of `compiler`, `kinematics`, `physics`, `film` or `geometry`, and again after changing anything it reaches.

A service is the function behind a query that a package installs in the compiler. Export it from its own file in `src/services/`. Keep its helpers in `src/internal/`.

## Verdict

Each service, and each public function outside `geometry`, has a statement below its package's `predicate/` with one `##` section for each clause. Compare the section with the source, including every helper, type and shared table the function reaches, also in other packages. Then end it with exactly one of these lines:

```md
- satisfied: true
- satisfied: false
```

- Write `true` only when the source keeps the whole clause, including what the section does not mention.
- Write `false` when any part of the clause is broken or unproven. Before the line, name the part, its place in the source and the repair.

Repair a `false` in the source, then write the section again. Never reach `true` by rewording the section or narrowing the clause.

`pnpm evidence` lists every section whose line is missing, malformed or `false`. It cannot see a `true` that the source contradicts. Change such a line to `false`.
