# src/narrative/IAutoMovieEvidenceNarrativeProps.ts#IAutoMovieEvidenceNarrativeProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The union selects one of two routes that every production can use, held as one table (src/internal/manuscript/STORY_ROUTES.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file imports only types, and the public entry exports it with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The declaration is unchanged since `v0.5.1`. The claims a route assembles were not compared with that release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/config/AutoMovieEvidenceConfig.public.test.ts exercises both `mode: "short"` and `mode: "long"` directly through `AutoMovieEvidenceConfig.create`, verifying their emitted claims, instruction coverage, scopes, outline stage fallback/override, and stage refusals. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true

# src/narrative/IAutoMovieEvidenceNarrativeProps.ts#IAutoMovieEvidenceNarrativeProps.IShort

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The short route fixes a brief and a screenplay layer for every production that selects it. Subject folders inside the brief are free.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The interface uses the checker's `IEvidenceClaim` as a type only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The declaration is unchanged since `v0.5.1`, and the type still keeps the pilot scope off this route.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/narrative/IAutoMovieEvidenceNarrativeProps.ts now states that `IShort` checks top-level `docs/instructions/*.md` files on screenplay sections. src/config/AutoMovieEvidenceConfig.public.test.ts tests `mode: "short"` through `AutoMovieEvidenceConfig.create` for default vs `complete-work` scope, top-level instruction coverage, auto-research activation and override, stage handover, pilot refusal, and out-of-route stage refusals. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true

# src/narrative/IAutoMovieEvidenceNarrativeProps.ts#IAutoMovieEvidenceNarrativeProps.ILong

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The long route fixes four layers for every production that selects it. Film, part and episode folders are free.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The interface uses the checker's `IEvidenceClaim` as a type only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The declaration is unchanged since `v0.5.1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

`createRouteStory` now refuses a pilot `part` that matches no files in a populated partitioned layer, and src/narrative/IAutoMovieEvidenceNarrativeProps.ts states `ILong`'s top-level `docs/instructions/*.md` coverage. src/config/AutoMovieEvidenceConfig.public.test.ts tests `mode: "long"` through `AutoMovieEvidenceConfig.create` for `settings`, `index` fallback and override, `treatments`, `scripts`, `screenplay`, matching and missing pilot parts, and out-of-route refusals. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
