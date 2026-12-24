---
name: contracts
description: Tests the observable promises of motion primitives and templates.
---

# Motion contracts

Test what must hold before, during and after the action, apart from the freedoms left to the performer.

- State the promise of a case as required conditions in its declaration, and read from the compiler's report what is met and by how much the rest is missed. List an intended miss as expected. The compiler already judges each goal and key, so promise only an independent effect.
- Ask for the tolerance that the staging states. Never require a zero error or equal floating-point numbers from two compilations.
- Take bodies, parts, sites and coordinates as parameters in a primitive or template. Only a case names a figure.

| Task | Read |
| --- | --- |
| Test a primitive's promise | [Primitives](primitives.md) |
| Test a template's promise | [Templates](templates.md) |

## Verdict

In this repository, each public function has a statement below `predicate/` with one `##` section for each clause of its page above. Compare the section with the source, including every helper, type and shared table the function reaches. Then end it with exactly one of these lines:

```md
- satisfied: true
- satisfied: false
```

- Write `true` only when the source keeps the whole clause, including what the section does not mention.
- Write `false` when any part of the clause is broken or unproven. Before the line, name the part, its place in the source and the repair.

Repair a `false` in the source, then write the section again. Never reach `true` by rewording the section or narrowing the clause.

Run `pnpm evidence` to list every section whose line is missing, malformed or `false`. It cannot detect a `true` that the source contradicts. Change such a line to `false`.
