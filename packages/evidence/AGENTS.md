# Evidence

`@automovie/evidence` assembles the Evidence configuration that checks every citation between a production's settings, treatments, scripts, screenplay and code, so that no subject, event or scene is lost between them. Every film needs it, so never remove it or make it optional.

It owns the description of story layers and source kinds as data, the claims that follow from it, and the validation of contract, outline and catalog layouts. Parsing evidence and judging claims belong to `@wrtnlabs/evidence`. Follow the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

| Task | Skill |
| --- | --- |
| Add or change a layer, source kind, claim family, host population, review lineage or stage activation, or read an older production layout | [Claims](.agents/skills/claims/SKILL.md) |

## Code

Keep `AutoMovieEvidenceConfig.create` and its option types backward compatible.

A production's files are external data in another repository, which this package cannot migrate. Decode every layout a supported production can hold by its grammar under [inputs](../../.agents/skills/development/implementation.md#inputs), as [reading existing productions](.agents/skills/claims/SKILL.md#read-existing-productions) directs.

Import only types from `@wrtnlabs/evidence`, so that creating a configuration never loads the checker or runs its parsers.

When `@wrtnlabs/evidence` is upgraded, run the test that compares `createFileSelection` with its `EvidenceFileGlob`.
