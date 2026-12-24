# Compiler

`@automovie/compiler` is the executable SDK. It owns declaration sessions, incremental database state, lazy family registration, dependency tracking, stored results and the binding of prepared readers to revisions. Domain algorithms belong to the implementation packages, and the authoring AST and shared data contracts to `@automovie/interface`.

The compiler, in the rules of every package, is this package together with the implementation packages whose queries it installs. It owns every domain algorithm, physical calculation, selection, solve and check. Judge an expression by what it decides: even a single multiplication belongs here when it derives a physical result, such as mass from density and volume.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Define a query's result or reader, track its reads or keep its result across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Check loading, results across edits or cost | [Verification](.agents/skills/verification/SKILL.md) |

- When a motion, body or object cannot be expressed, the general language lacks a service. Add it for every rig, never code for the case.
- Say in the result what was not calculated. Never pass it off as zero or as success.
- Let each owner register its queries, bodies and products under their names, and look them up. Never list them in code.
- Expose the entire public SDK through `src/index.ts`. Never export a package subpath.
- Install a family's queries and initialize its tables on its first request, never on import.
- Import implementation packages statically and only through their public roots. They never import this package. From highest to lowest they are `film`, `kinematics`, `physics`, `geometry`, then `interface`, and each may import lower ones. Of these, `film` alone imports `human`. This package imports `human` only to install its queries and check its prepared skins, and calculates nothing with a person.
- Import no `node:` module in shipped source, so that the SDK runs in a browser.
