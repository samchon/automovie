# Compiler

`@automovie/compiler` is AutoMovie's executable SDK boundary. It owns declaration sessions, incremental database state, lazy family registration, dependency tracking, stored results, archive adoption and the binding of prepared readers to revisions. Domain algorithms belong to the implementation packages, and the authoring AST and shared data contracts to `@automovie/interface`.

The compiler, in the rules of every package, is this package together with the implementation packages whose queries it installs. It owns domain algorithms, physical calculations, admission, selection, solving, sampling, validation and optimization. Judge an expression by what it decides: even a single multiplication belongs here when it derives a physical result, such as mass from density and volume.

Sessions, the database and dependency tracking [treat every query alike](.agents/skills/contracts/clauses.md#no-subject-knowledge), by its declared inputs, recorded reads, result and findings.

- Expose the entire public SDK through `src/index.ts`. Never export a package subpath.
- Install a family's queries and initialize its tables on its first request, never on import, and check it under [loading](.agents/skills/verification/SKILL.md#loading).
- Import implementation packages statically and only through their public roots. They never import this package. From highest to lowest they are `film`, `kinematics`, `physics`, `geometry`, then `interface`, and each may import lower ones. Of these, `film` alone imports `human`. This package imports `human` only to install its queries and check its prepared skins, and calculates nothing with a person.
- Import no `node:` module in shipped source, so that the SDK runs in a browser.
- Keep database storage, session internals and tracking details private.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Define a query's result, failure or prepared reader, track its reads or keep its result across edits | [Incremental queries](.agents/skills/incremental/SKILL.md) |
| Check the public result, dependency trace, import cost or runtime cost of a change | [Verification](.agents/skills/verification/SKILL.md) |
