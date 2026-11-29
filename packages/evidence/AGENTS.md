# Evidence package

`@automovie/evidence` owns the Evidence configuration a production runs: `AutoMovieEvidenceConfig.create` assembles the engineering, narrative, development and research claims over the production's contracts. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| The contract and skill text a production answers | `template/scaffold` |
| This repository's own claims | `config/src/createEvidenceConfig.ts` |
| The checklist runner | `@wrtnlabs/evidence` |

## Coupling to the scaffold

The claims address files by the layout the scaffold installs: bundled contracts under `.agents/skills` (`SKILLS_ROOT`), or the workspace tree that the `skills` option names, and the production's own `work` and `language` contracts under `docs/contracts`. `assertProductionContractLayout` refuses the retired `contracts/story` location. Change a contract path here and in `packages/template/scaffold` in the same change, because a generated production fails Evidence when they disagree.

Adding, renaming or removing a checklist H2 needs an authorized migration, as [editing the checklists](../../.agents/skills/contracts/SKILL.md#editing-the-checklists) says.

## Checks

Tests live in `test/src/features/evidence/` and are named `test_evidence_<case>`; select them by substring under [validation](../../.agents/skills/development/validation.md). A layout change also needs `pnpm run evidence` in a generated project, under [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
