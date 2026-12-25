# src/config/IAutoMovieEvidenceConfigProps.ts#IAutoMovieEvidenceConfigProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The options are a location, a reference folder, stages, native claims and descriptions of the story and the code. None names a production or a story, and `claims` carries a production's own rules as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file declares one interface, and its only checker import is `import type { IEvidenceClaim }`. The public entry exports it with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

Against `v0.5.1` the members only grew (`engineering`, and layers as a `narrative` choice). When `skills` is omitted, `assertProductionContractLayout` (src/internal/assertProductionContractLayout.ts) refuses retired `.agents/skills/contracts/{development,story}` alongside `{work,language}` with errors naming their `docs/contracts/...` destinations, while explicit `skills: ".agents/skills"` remains supported. Verified through `AutoMovieEvidenceConfig.create` in src/config/AutoMovieEvidenceConfig.public.test.ts (`vitest run --maxWorkers=1`: 20/20 files, 53/53 tests passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/config/AutoMovieEvidenceConfig.public.test.ts tests `AutoMovieEvidenceConfig.create` directly for relative and absolute external `skills` folders outside the production, each `engineering` stage (`evidence`, `complete`, `disabled`, and unknown-stage refusal), relative `location` refusal, `research` stages (`evidence`, `complete`, `disabled`, auto on `short`, and unknown-stage refusal), and cloning of `claims`, alongside src/config/AutoMovieEvidenceConfig.test.ts and packages/cli/src/scaffold/evidenceConfiguration.test.ts. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
