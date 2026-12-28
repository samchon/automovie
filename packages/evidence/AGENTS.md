# Evidence

`@automovie/evidence` assembles the configuration that checks every citation between a production's settings, treatments, scripts, screenplay and code, together with its development and engineering checklist claims, so that no subject, event, scene or gate is lost between them. Every film needs it, so never remove it or make it optional. `@wrtnlabs/evidence` parses and judges the claims.

| Task | Skill |
| --- | --- |
| Write or change a public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Add or change a layer, source kind, claim, host population, review lineage or stage activation, or read an older production layout | [Claims](.agents/skills/claims/SKILL.md) |

Never add a claim, exclusion or folder for one production or story. When a true citation is refused or a false one passes, correct the rule for every production.

- Keep `AutoMovieEvidenceConfig.create` and its option types backward compatible.
- Import only types from `@wrtnlabs/evidence`, so that creating a configuration never loads the checker.
- After upgrading it, run the test that compares `createFileSelection` with its `EvidenceFileGlob`. Add no second matcher.
