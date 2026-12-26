# src/narrative/AutoMovieEvidenceProductionStage.ts#AutoMovieEvidenceProductionStage

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The three states apply to any layer or development stage and name no production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file declares one type alias and imports nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The type is unchanged since `v0.5.1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/narrative/AutoMovieEvidenceProductionStage.ts now documents that named narrative routes refuse `"evidence"` and `"complete"` on layers outside the route, and `assertRootStages` in src/internal/configuration/createEvidenceConfiguration.ts refuses unknown runtime stage values on `engineering`, `research`, and `development.{entities,behaviors,composition,catalog}` matching route and layer validation. src/config/AutoMovieEvidenceConfig.public.test.ts tests `"disabled"`, `"evidence"`, `"complete"`, out-of-route refusals, and unknown stage refusals across every stage property through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
