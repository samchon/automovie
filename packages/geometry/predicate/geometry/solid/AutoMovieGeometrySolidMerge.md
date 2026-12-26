# src/geometry/solid/AutoMovieGeometrySolidMerge.ts#AutoMovieGeometrySolidMerge.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidMergeCreate`, `solidJoinCreate`, `solidJoinCompose`, `solidIntersectionTrace`, `solidRail*`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidMerge.ts:37) is decided solely by the supplied surfaces, seed, parameter, tolerance and width laws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidMergeCreate`, `solidJoinCreate`, `solidJoinCompose`, `solidIntersectionTrace`, `solidRail*`) was read in full. Method: composes an outside-kept solid join along the traced surface-surface intersection curve (`solidIntersectionTrace`), solving host and part rails with optional bounded chord clamping (`SOLID_JOIN_CLAMP_SPREAD = 16`, `SOLID_JOIN_CLAMP_STEPS = 60`, `SOLID_JOIN_CLAMP_SHRINK = 0.8`, diagnostic `level: 6`). Violated trace, rail, or kept-side premises return `{ join: null, diagnostics }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidMerge.test.ts` and `src/geometry/solid/AutoMovieGeometrySolidOperations.test.ts` across cylinder-plane and perpendicular cylinder-cylinder contacts at unrelated scales (`0.5`, `2.5`) and rotated 3D axes, plus kept-side refusal diagnostics.

- satisfied: true
