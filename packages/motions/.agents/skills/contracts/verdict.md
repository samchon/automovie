# Verdict

In this repository, each public function has a statement below `predicate/` with one `##` section for each clause of its page, [Primitives](primitives.md) or [Templates](templates.md). End a section with `- satisfied: true` only when the source it reaches keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Repair the source, then write the section again. Never reach `true` by rewording the section or narrowing the clause. `pnpm evidence` lists every open section but cannot detect a `true` that the source contradicts.
