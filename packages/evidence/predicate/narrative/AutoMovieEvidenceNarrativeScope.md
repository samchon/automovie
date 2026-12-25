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

Broken for a part that does not exist; see `AutoMovieEvidenceNarrativeScope.IFirstPartPilot`. No test passes `scope` through `create`. Repair: that of `IFirstPartPilot`.

- satisfied: false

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

Unproven. The default scope is tested on `createRouteStory` with scenes at several depths (src/internal/manuscript/createRouteStory.test.ts:14), and no test passes this variant through `create`. Repair: assert through `create` that an omitted scope and `complete-work` give the same claims.

- satisfied: false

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

Broken. `readPart` (src/internal/manuscript/createRouteStory.ts:90) checks only the spelling of `part`. A part that no folder has selects no script or screenplay file, and a claim that selects no file is inactive, so a mistyped part in an `evidence` stage passes with those layers unchecked. Parts that exist are tested on `createRouteStory` only. Found by reading the code and the checker's rule; not run. Repair: refuse a part that selects no folder while a partitioned layer holds other files, and test it through `create`.

- satisfied: false
