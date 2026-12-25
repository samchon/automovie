# src/narrative/IAutoMovieEvidenceCitation.ts#IAutoMovieEvidenceCitation

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

A citation names a layer of the production and patterns inside it. `createLayerReference` builds its reference from those values alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file declares one interface and imports nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such type. `except` patterns are applied by the one matcher and by the checker itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

`createLayerClaims` (src/internal/claims/narrative/createLayerClaims.ts) now defaults omitted `hosts` to `"file"` whenever `single: true`, so `singleEvidencePerSymbol` binds once per file instead of demanding a citation under every heading and file. src/config/AutoMovieEvidenceConfig.public.test.ts tests `units`, `except`, `exclusion: false`, and `single: true` without `hosts` (both separate and joined) through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
