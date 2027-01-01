# src/skinning/mesh-follow/prepare.ts#prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/prepareMeshFollow.ts` prepares a neutral sheet, then binds the supplied points and returns a pose evaluator. Physics's `src/internal/garment-carry/prepareGarmentCarrying.ts` supplies the lattice and uses the evaluator. Geometry owns surface attachment. The caller owns subsequent contact resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Invalid spacing, detour and home radius are refused in that order before topology construction. Nonmanifold and empty sheets are refused before boxing. In `src/internal/mesh-follow/operations/prepareMeshFollow.ts`, `bind` checks anchor indices before the optional error budget. Negative or nonfinite budgets fail before point binding.
- Shape construction: Applied. For P points with D direct-only attachments, there are at most 8(P − D) nonzero corner terms. A lattice node uses one term. A positive budget adds one direct reference per adjustable lattice point, at most P direct bindings in total. Held points, zero budgets and unrepresentable cell indices bypass corner searches. No body mass is evaluated.
- Spatial queries: Applied. A supplied anchor costs one face projection instead of a hierarchy search. Otherwise `findMeshPlace` locates the point. For U distinct active lattice corners, `free` makes U unrestricted queries instead of one per term. The connected fallback uses one lazy `src/internal/mesh-follow/prepareMeshReach.ts` search per point, discovering each face at most once. For each rejected corner `nearestRound` projects once per face of the retained neighborhood.
- Coupling: Applied. A corner key includes its face so two layers can share a spatial lattice without taking each other's motion. `bindMeshPoint` stores the offset along the neutral frame.
- Numerical decisions: Applied. `prepareMeshReach` carries the greatest squared distance along the cheapest connected path. The first predecessor popped has minimum path cost, so taking its maximum with the destination cost is final. `prepareMeshDistance` refines at most once per discovered face, including when comparing two costs that saturate. `nearestRound` resolves ties by connectivity then ordinal. `carryFrame` tries adjacent frames after exact collapse and reports the original ordinal if none works.
- Approximation: Applied. Omission requests the lattice field itself. For a positive limit, `followMesh` poses both the interpolant and the direct binding, sharing each carrier frame. It reads the stored seed and rounds the direct coordinates to the same output precision. Subtracting the smaller from the larger with `src/internal/binary64/directedOperations/upperSum.ts` and summing upward bounds the L1 difference, hence the Euclidean displacement. If the bound exceeds the limit or fails comparison, all three coordinates come from the direct binding. A hinge at (1/8, 0, 0) interpolated to (1/16, 0, 1/16) thus requires a budget of at least 1/8 metre. Held points always take the direct binding.

Physics's `src/internal/garment-carry/prepareGarmentCarrying.ts` passes the resolved settlement tolerance in metres and uses the original chart for an unchanged skin. This bounds the seed only. The contact decision uses the settled geometry. In `src/internal/garment-carry/prepareGarmentSettle.ts`, after finishing and any crossing repairs, `contactMiss` refreshes every sample and measures active layer planes, rises, skin and opposite stops. The returned maximum includes those misses, movement and stitch error. The carrier reports remaining crossings and residuals above tolerance through the supplied callbacks. No equality of final equilibria is assumed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A supplied sheet and root avoid both builds. Otherwise `prepareMeshSheet` and `boxMeshSheet` each run once before the returned binder. Within a binding, `free` shares nearest places and `known` shares bound corner-face pairs. Poses reuse the binding while reading current coordinates. The caller must replace topology and neutral bindings after relevant edits. Appearance alone is absent from the inputs.

- satisfied: true
