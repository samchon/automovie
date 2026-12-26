# src/development/IAutoMovieEvidenceDevelopmentProps.ts#IAutoMovieEvidenceDevelopmentProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

Each stage selects fixed source folders for every production (src/internal/claims/DEVELOPMENT_SOURCES.ts), and `sources` adds further kinds as data. No stage names a production or a story.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file imports only types and declares one interface, which the public entry exports with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

Against `v0.5.1` the interface only gained the optional `sources`, so every earlier value is still accepted. The stages select files by patterns the checker matches itself. The moved `skills` default that decides where their checklists lie is recorded on `IAutoMovieEvidenceConfigProps`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

`createEvidenceConfiguration` and `createDevelopmentContractClaims` now resolve `composition`'s screenplay citation from a described `screenplay` layer's root and file patterns in `mode: "layers"`, and omit the screenplay citation when described layers have no `screenplay` layer and no files under `docs/body/screenplay`. src/config/AutoMovieEvidenceConfig.public.test.ts verifies `entities`, `behaviors`, `composition`, `catalog` (auto-enable and missing-layout error), custom screenplay roots, and screenplay-less described layers through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
