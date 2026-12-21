# Evidence

`@automovie/evidence` assembles an Evidence configuration for productions with existing review data. It owns claim populations, validation of contract, canon and catalog layouts, and the internal verification of scoped metadata rewrites without loading the external checker at configuration time. Parsing evidence and judging claims belong to `@wrtnlabs/evidence`. New projects have no dependency on this package. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

| Task | Skill |
| --- | --- |
| Add or change a claim family, host population, review lineage or stage activation, or read an older production layout | [Claims](.agents/skills/claims/SKILL.md) |
| Rewrite evidence comments, acknowledgements, reviews or fingerprints, or prove a rewrite changed no authored byte | [Metadata rewrites](.agents/skills/metadata/SKILL.md) |

The public API is `AutoMovieEvidenceConfig.create` and its option types. Keep it and the production layouts it reads compatible with user-supplied data.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/evidence test <path>` from the root. [Testing](../../.agents/skills/development/testing/running.md)
