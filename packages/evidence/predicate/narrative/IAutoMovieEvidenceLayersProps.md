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

Unproven. The shipped table of described layers runs through `create` and the real checker on a film with parts and episodes, a short and an empty production (packages/cli/src/scaffold/evidenceConfiguration.test.ts:38). No test passes `claims` in this mode, moves a layer's `stage`, or meets a layer error through `create`. Repair: add those cases through `create`.

- satisfied: false
