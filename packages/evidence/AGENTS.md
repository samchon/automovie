# Evidence

`@automovie/evidence` assembles an Evidence configuration for productions with existing review data. It owns the claim populations, the validation of contract, canon and catalog layouts, and the internal check of metadata rewrites. Parsing evidence and judging claims belong to the external checker, `@wrtnlabs/evidence`. New projects have no dependency on this package. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

The public API is `AutoMovieEvidenceConfig.create` and its option types. Keep it and the production layouts it reads compatible with user-supplied data.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/evidence test <path>` from the root. [Testing](../../.agents/skills/development/testing/running.md)

## Skills

Open the applicable skill under this package for the task.

| Skill | Use when |
| --- | --- |
| [claims](.agents/skills/claims/SKILL.md) | Add or change a claim family, its host population, review lineage or stage activation, or read an older production layout |
| [metadata](.agents/skills/metadata/SKILL.md) | Rewrite evidence comments, acknowledgements, reviews or fingerprints, or verify such a rewrite |
