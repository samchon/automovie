---
name: contracts
description: Tests the observable promises of motion primitives and templates.
---

# Motion contracts

State the promise of a case as required conditions in its declaration, and read from the compiler's report what is met and by how much the rest is missed. The compiler already judges each goal and key, so promise only an independent effect.

Ask for the tolerance that the staging states. Never require a zero error or equal floating-point numbers from two compilations. Only a case names a figure.

| Task | Read |
| --- | --- |
| Test a primitive's promise | [Primitives](primitives.md) |
| Test a template's promise | [Templates](templates.md) |

## Verdict

In this repository, each public function has a statement below `predicate/` with one `##` section for each clause of its page above. End a section with `- satisfied: true` only when the source it reaches keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Repair the source, then write the section again. Never reach `true` by rewording the section or narrowing the clause. `pnpm evidence` lists every open section but cannot detect a `true` that the source contradicts.
