# src/narrative/IAutoMovieEvidenceProductionConstruction.ts#IAutoMovieEvidenceProductionConstruction

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The members are the layers and the outline of the two shared routes, each with a stage. None belongs to one production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file imports one local type only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The declaration is unchanged since `v0.5.1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/config/AutoMovieEvidenceConfig.public.test.ts asserts `brief`, `settings`, `index` (both omitted fallback to `settings` and explicit override), `treatments`, `scripts`, and `screenplay` stages together with every out-of-route refusal (`settings` and `index` on `short`, `brief` on `long`) through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
