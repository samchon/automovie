# src/skinning/mesh-follow/prepare.ts#prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/prepareMeshFollow.ts` prepares a neutral sheet, then binds the supplied points and returns a pose evaluator. Physics's `src/internal/garment-carry/prepareGarmentCarrying.ts` supplies the lattice and uses the evaluator. Geometry owns surface attachment. The caller owns subsequent contact resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Invalid spacing, detour and home radius are refused in that order before topology construction. Nonmanifold and empty sheets are refused before boxing.
- Shape construction: Applied. For P points at most 8P nonzero lattice terms enter binding. A point at a lattice node needs one corner instead of eight. No body mass is evaluated.
- Spatial queries: Applied. `findMeshPlace` supplies the nearest place. `prepareMeshReach` restricts a disconnected choice to the connected neighborhood. `nearestRound` compares candidate projections when the unconstrained choice cannot carry the point.
- Coupling: Applied. A corner key includes its face so two layers can share a spatial lattice without taking each other's motion. `bindMeshPoint` stores the offset along the neutral frame.
- Numerical decisions: Applied. `prepareMeshReach` carries the greatest squared distance along the cheapest connected path. The first predecessor popped has minimum path cost, so taking its maximum with the destination cost is final. `prepareMeshDistance` refines at most once per discovered face, including when comparing two costs that saturate. `nearestRound` resolves ties by connectivity then ordinal. `carryFrame` tries adjacent frames after exact collapse and reports the original ordinal if none works.
- Approximation: Unresolved. A fixed hinge at x = 1/8 between two corners at x = 0 and 1/4 can move to (1/16, 0, 1/16) in the interpolant when the right panel turns ninety degrees. Physics passes cloth.held into prepareMeshFollow through prepareGarmentCarrying. Those points use the anchor frame directly and keep this hinge fixed. For adjustable points the interpolant remains. Geometry and Physics still need to bound its error after settlement or use direct evaluation when contact could change.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A supplied sheet and root avoid both builds. Otherwise `prepareMeshSheet` and `boxMeshSheet` each run once before the returned binder. Within a binding, `free` shares nearest places and `known` shares bound corner-face pairs. Poses reuse the binding while reading current coordinates. The caller must replace topology and neutral bindings after relevant edits. Appearance alone is absent from the inputs.

- satisfied: true
