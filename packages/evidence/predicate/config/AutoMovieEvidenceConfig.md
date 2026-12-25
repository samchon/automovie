# src/config/AutoMovieEvidenceConfig.ts#AutoMovieEvidenceConfig.create

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The non-test sources under `src` were read in full. `create` forwards to `createEvidenceConfiguration` (src/config/AutoMovieEvidenceConfig.ts:30), and no builder it reaches names a production or a story. The paths the package fixes, such as `src/composition` and `docs/body`, and the two route tables apply to every production that selects the same option.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

Every import of `@wrtnlabs/evidence` outside a test is `import type`. src/config/AutoMovieEvidenceConfig.test.ts makes the checker module throw on load, imports the public entry and calls `create`. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed all 48 tests of `packages/evidence`, whose `src` is unchanged since.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

Broken. In `v0.5.1`, a production that omitted `skills` read its development and story contracts from `.agents/skills`. `create` now reads them from `docs` (src/internal/resolveSkillsDirectory.ts:12), and src/internal/assertProductionContractLayout.ts:22 refuses only the old `work` and `language` folders. Contracts left in the old `development` or `story` folders are not named: required checklists then fail as empty references, and each optional story checklist is silently dropped. The matcher half holds: src/internal/selection/createFileSelection.ts is the only one, and its comparison with `EvidenceFileGlob` passed in the CI job above. Repair: refuse the old `development` and `story` folders with an error that names the new path, or read the old default when the new one is absent, and test it through `create`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Broken. Two suites call `create`. src/config/AutoMovieEvidenceConfig.test.ts:11 checks that a supplied claim is copied. packages/cli/src/scaffold/evidenceConfiguration.test.ts:38 runs the real checker over the shipped table of described layers on three layouts, and passed in the CI job above. Neither reaches a stage exception or a layout error; those are tested on internal builders. Two layouts the option types admit also fail through `create`: `composition` with a screenplay layer outside `docs/body/screenplay` (see `IAutoMovieEvidenceDevelopmentProps`), and `single` without `hosts` (see `IAutoMovieEvidenceCitation`). Repair: correct both, then add the stage exceptions and layout errors through `create`.

- satisfied: false
