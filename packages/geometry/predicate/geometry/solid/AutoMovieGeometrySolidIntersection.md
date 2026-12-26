# src/geometry/solid/AutoMovieGeometrySolidIntersection.ts#AutoMovieGeometrySolidIntersection.trace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`trace`, `solidIntersectionTrace`, `solidIntersectionTraceCreate`, `solidIntersectionWalkCreate`, `solidTraceLawOf`, `solidTraceSolve*`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `trace` (src/geometry/solid/AutoMovieGeometrySolidIntersection.ts:78) is decided solely by its supplied surfaces, seed, parameter law and limits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`trace`, `solidIntersectionTrace`, `solidIntersectionTraceCreate`, `solidIntersectionWalkCreate`, `solidTraceLawOf`, `solidTraceSolve*`) was read in full. Method: delegates to `solidIntersectionTraceCreate` with default arc-walk budgets `SOLID_INTERSECTION_WALK_STEPS = 64` and `SOLID_INTERSECTION_WALK_POINTS` (Patrikalakis, Maekawa & Cho ch. 5; Allgower & Georg 1990 ch. 2), checking `count >= 8`, closure within `10 * tolerance`, domain containment and grazing diagnostics (`level: 6`). Failed seeds, non-periodic parts, invalid counts/tolerances or lost branches return `{ curve: null, diagnostics }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidOperations.test.ts` on perpendicular cylinders across unrelated scales (`0.5`, `2.5`) and rotated 3D axes, plus `{ curve: null }` refusal for `count < 8`.

- satisfied: true
