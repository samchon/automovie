# src/config/AutoMovieEvidenceConfig.ts#AutoMovieEvidenceConfig.create

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The non-test sources under `src` were read in full. `create` forwards to `createEvidenceConfiguration` (src/config/AutoMovieEvidenceConfig.ts:30), and no builder it reaches names a production or a story. The paths the package fixes, such as `src/composition` and `docs/body`, and the two route tables apply to every production that selects the same option.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

Every import of `@wrtnlabs/evidence` outside a test is `import type`. src/config/AutoMovieEvidenceConfig.test.ts makes the checker module throw on load, imports the public entry and calls `create`. CI `unit (rest)` job 160235514070 on `0c3c9c9833` passed all 48 tests of `packages/evidence`, whose `src` is unchanged since.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`create` defaults `skills` to `docs` (src/internal/resolveSkillsDirectory.ts:12), and `assertProductionContractLayout` (src/internal/assertProductionContractLayout.ts) refuses retired `.agents/skills/contracts/story/{work,language}` unconditionally and also refuses retired `.agents/skills/contracts/development` and `.agents/skills/contracts/story` (when other entries exist) whenever `skills` is omitted, naming the `docs/contracts/...` destination so no checklist is silently dropped; explicit `skills: ".agents/skills"` continues to work. The matcher half holds: src/internal/selection/createFileSelection.ts is the only one. Verified through `AutoMovieEvidenceConfig.create` in src/config/AutoMovieEvidenceConfig.public.test.ts; `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/config/AutoMovieEvidenceConfig.test.ts checks no-parser loading and claim copying, packages/cli/src/scaffold/evidenceConfiguration.test.ts runs the real checker on three layouts, and src/config/AutoMovieEvidenceConfig.public.test.ts exercises `AutoMovieEvidenceConfig.create` directly across unrelated layouts including stage exceptions, layout errors, custom screenplay folders under `mode: "layers"` with `development.composition`, and `single: true` without `hosts` defaulting to `"file"`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
