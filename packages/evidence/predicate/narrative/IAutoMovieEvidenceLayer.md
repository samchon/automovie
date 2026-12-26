# src/narrative/IAutoMovieEvidenceLayer.ts#IAutoMovieEvidenceLayer

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

A layer's name, folder, files, stage, citations, checklists and outline are all data. `createLayerStory` names no layer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file imports only types, and the public entry exports it with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such type. `files` follow the one matcher's rules, which the comparison test holds to the checker's.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/narrative/IAutoMovieEvidenceLayer.ts now states that one-to-one outline entry matching requires the `principles/index.md` and `obligations/index.md` contract pair, and `validateLayerOutline` (src/internal/manuscript/validateLayerOutline.ts) refuses files whose encoded outline anchors collide (such as `cast/hero.md` and `cast--hero.md`). src/config/AutoMovieEvidenceConfig.public.test.ts tests `stage`, `instructions` (`"every"` and `"selected"`), `contracts`, `outline` (without pair, partial pair refusal, full pair, and colliding anchor refusal) through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true

# src/narrative/IAutoMovieEvidenceLayer.ts#IAutoMovieEvidenceLayer.ICitation

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The relation adds only the host kind to a citation between two layers the production names.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The interface extends a local type and imports nothing from the checker.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such type, so no earlier configuration depends on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

`createLayerClaims` (src/internal/claims/narrative/createLayerClaims.ts) now defaults omitted `hosts` to `"file"` when `single` is `true`, and `IAutoMovieEvidenceLayer.ICitation.hosts` documents this behavior. src/config/AutoMovieEvidenceConfig.public.test.ts tests omitted `hosts` with `single: true`, joined `exclusion: false` citations on `"file"` and `"h2"` hosts, and separate citations through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
