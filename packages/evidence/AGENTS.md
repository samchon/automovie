# Evidence

`@automovie/evidence` provides an optional integration for existing productions. Keep the parser and configuration API compatible with user-supplied data. New projects have no dependency on this package. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/evidence test <path>` from the root. [Testing](../../.agents/skills/development/testing/running.md)

## Skills

Open the applicable skill under this package for the task.

| Skill | Use when |
| --- | --- |
| [claims](.agents/skills/claims/SKILL.md) | Add or change a claim family, its host population, review lineage or stage activation, or read an older production layout |
| [metadata](.agents/skills/metadata/SKILL.md) | Rewrite evidence comments, acknowledgements, reviews or fingerprints, or verify such a rewrite |
