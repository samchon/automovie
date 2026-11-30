# Evidence

`AutoMovieEvidenceConfig.create` assembles engineering, narrative, development and research claims for productions. Edit repository claims in `config/src/createEvidenceConfig.ts` and shipped contract text in `template/scaffold`. `@wrtnlabs/evidence` runs the checks.

## Change contract paths

Resolve shared contracts from `.agents/skills` or the workspace tree named by `skills`. Keep the production's work and language contracts under its `docs/contracts`. `assertProductionContractLayout` refuses those two families under the skills tree's `contracts/story`.

Change contract paths here and in the scaffold together. Follow [checklist migration](../../.agents/skills/contracts/SKILL.md#editing-the-checklists) for an H2 change.

## Verify

Select `test_evidence_<case>` under [validation](../../.agents/skills/development/validation.md#tests). For a layout change, run `pnpm run evidence` in a [generated project](../../.agents/skills/development/validation.md#scaffold-distribution).
