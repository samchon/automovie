---
name: contracts
description: Defines what a model or environment must permit across authored variations.
---

# Archetype contracts

State which uses each variation preserves and which it changes. A narrower opening may still admit a person while excluding a carried object. Judge each use against its own requirements.

Test each source function's promise through the public SDK: what it promises, the options and dimensions that change it, the finding that names an impossible input beside the drawn result and the shared laws its page lists. Test public behavior, never copied declaration values, an old implementation's output or an internal calculation.

| Task | Read |
| --- | --- |
| Specify a family or a shared component | [Models](models.md) |
| Specify a usable layout | [Environments](environments.md) |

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
