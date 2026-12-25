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

Unproven. Both routes are tested on internal builders, and no test passes either through `create`. Repair: assert the exact claims of each route through `create`.

- satisfied: false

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

Unproven. Stage handover, research selection and refused stages are tested on `createEvidenceConfiguration` (src/internal/configuration/createEvidenceConfiguration.test.ts:241, 312 and 457), not through `create`. Its instruction coverage reads only the top level of `docs/instructions` (src/internal/claims/narrative/createInstructionCoverageClaim.ts:36). Repair: move these cases to `create` and state the instruction depth.

- satisfied: false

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

Unproven. The long route's references, pilot selection and outline stages are tested on internal builders (createLayerClaims.test.ts:31, createRouteStory.test.ts:14, createOutlineClaims.test.ts:114), and no test passes `mode: "long"` through `create`. A part that does not exist passes silently; see `AutoMovieEvidenceNarrativeScope.IFirstPartPilot`. Repair: correct that and assert the route through `create`.

- satisfied: false
