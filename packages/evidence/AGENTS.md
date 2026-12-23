# Evidence

Whoever makes a film works out its story and screenplay with `@automovie/evidence`. It assembles the Evidence configuration that checks every citation between a production's settings, treatments, scripts, screenplay and code, so that no subject, event or scene is lost between them. Films need this package. Never remove it or treat it as optional.

It owns claim populations, validation of contract, canon and catalog layouts, and the internal verification of scoped metadata rewrites. Parsing evidence and judging claims belong to `@wrtnlabs/evidence`. Follow the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

| Task | Skill |
| --- | --- |
| Add or change a claim family, host population, review lineage or stage activation, or read an older production layout | [Claims](.agents/skills/claims/SKILL.md) |
| Rewrite evidence comments, acknowledgements, reviews or fingerprints, or prove a rewrite changed no authored byte | [Metadata rewrites](.agents/skills/metadata/SKILL.md) |

## Code

Keep `AutoMovieEvidenceConfig.create` and its option types backward compatible.

A production's files are external data in another repository, which this package cannot migrate. Decode every layout a supported production can hold by its grammar under [inputs](../../.agents/skills/development/convention.md#inputs), as [reading existing productions](.agents/skills/claims/SKILL.md#read-existing-productions) directs.

Import only types from `@wrtnlabs/evidence`, so that creating a configuration never loads the checker or runs its parsers.

When `@wrtnlabs/evidence` is upgraded, compare each local reproduction of its behavior with the installed checker: `prepareReviewSelection` with `EvidenceFileGlob`, and the declaration patterns in `src/internal/metadata/` with its grammar.
