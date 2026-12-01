# Evidence

`@automovie/evidence` assembles a production's engineering, narrative, development and research claims through `AutoMovieEvidenceConfig.create`; `@wrtnlabs/evidence` runs the checks. The repository's own claims belong to [createEvidenceConfig](../../config/src/createEvidenceConfig.ts) and shipped contract text to `template/scaffold`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Contract paths

Shared contracts resolve from `.agents/skills` or the workspace tree named by `skills`. A production keeps its work and language contracts under its `docs/contracts`, and `assertProductionContractLayout` refuses them under the skills tree's `contracts/story`.

Change contract paths here and in the scaffold together. Follow [checklist migration](../../.agents/skills/contracts/SKILL.md#editing-the-checklists) for an H2 change.

## Verify

Select `test_evidence_<case>` cases under [validation](../../.agents/skills/development/validation.md#tests). For a layout change, run `pnpm run evidence` in a [generated project](../../.agents/skills/development/validation.md#scaffold-distribution).
