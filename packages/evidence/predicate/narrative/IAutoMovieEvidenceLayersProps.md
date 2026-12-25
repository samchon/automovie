# src/narrative/IAutoMovieEvidenceLayersProps.ts#IAutoMovieEvidenceLayersProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The layers and extra claims are the production's own data. `createStory` sends them to `createLayerStory`, which adds no route or folder of a story.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

`IEvidenceClaim` is imported with `import type`, and the public entry exports the interface with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such mode. Adding it widens the `narrative` union, so every earlier configuration is still accepted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Alongside packages/cli/src/scaffold/evidenceConfiguration.test.ts, src/config/AutoMovieEvidenceConfig.public.test.ts exercises `mode: "layers"` through `AutoMovieEvidenceConfig.create` with extra `claims`, explicit `stage` values, custom roots, and layer definition errors (invalid name, duplicate name, unknown cited layer, self-citation, invalid root, and unknown stage). `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
