# src/narrative/IAutoMovieEvidenceNoNarrativeProps.ts#IAutoMovieEvidenceNoNarrativeProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The mode skips the story layers for any production with a supplied screenplay. `screenplay: "fixed"` changes the cited unit for all of them alike (src/internal/claims/createDevelopmentContractClaims.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

`IEvidenceClaim` is imported with `import type`, and the public entry exports the interface with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The declaration is unchanged since `v0.5.1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/narrative/IAutoMovieEvidenceNoNarrativeProps.ts now states that direct production instruction coverage checks top-level `docs/instructions/*.md` files. src/config/AutoMovieEvidenceConfig.public.test.ts asserts the exact claim list, `severity: "error"`, `screenplay: "fixed"`, top-level instruction realization reference, and extra `claims` through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
