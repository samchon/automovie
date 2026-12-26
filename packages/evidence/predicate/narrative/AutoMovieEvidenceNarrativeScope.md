# src/narrative/AutoMovieEvidenceNarrativeScope.ts#AutoMovieEvidenceNarrativeScope

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The union is the complete work or one part folder that the production names. No part name is built in.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file declares only types and imports nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

Against `v0.5.1` the union keeps its two variants, and `part` widened from `001-` names to any folder, so every earlier value is still accepted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

`createRouteStory` now refuses a pilot `part` that matches no files in a populated partitioned layer, and src/config/AutoMovieEvidenceConfig.public.test.ts verifies both `complete-work` (explicit and omitted) and `first-part-pilot` (matching folder, missing folder refusal, and non-partitioned route refusal) through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true

# src/narrative/AutoMovieEvidenceNarrativeScope.ts#AutoMovieEvidenceNarrativeScope.ICompleteWork

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The variant holds one mode literal and selects every authored file of a route.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The interface imports nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The interface is unchanged since `v0.5.1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

src/config/AutoMovieEvidenceConfig.public.test.ts asserts through `AutoMovieEvidenceConfig.create` that omitting `scope` and passing `{ mode: "complete-work" }` produce identical configurations, alongside src/internal/manuscript/createRouteStory.test.ts. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true

# src/narrative/AutoMovieEvidenceNarrativeScope.ts#AutoMovieEvidenceNarrativeScope.IFirstPartPilot

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

`part` is a folder the production names, found at any depth (src/internal/manuscript/createRouteStory.ts:58).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The interface imports nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`part` widened from `001-` names to `string` since `v0.5.1`, and `mode` is unchanged. The part is matched by the one matcher through `**/<part>/` patterns.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

`createRouteStory` (src/internal/manuscript/createRouteStory.ts) now checks each partitioned layer and refuses a pilot `part` that matches no files while the layer holds other files. src/config/AutoMovieEvidenceConfig.public.test.ts verifies a matching pilot part, the missing-part refusal, and non-partitioned route refusal through `AutoMovieEvidenceConfig.create`. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
