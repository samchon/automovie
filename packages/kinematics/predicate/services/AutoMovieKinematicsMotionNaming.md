# src/services/AutoMovieKinematicsMotionNaming.ts#AutoMovieKinematicsMotionNaming.index

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`index` builds maps from body, link, site and coordinate ids to numbers directly from `props.motion` (`src/services/AutoMovieKinematicsMotionNaming.ts`). It is independent of rig names and actions, uses no Geometry/Physics calculation beyond reading the stored motion, and performs no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One loop per body/link/site/coordinate name runs; bodies/rows absent from the motion are simply not indexed, and no excluded physics work exists.
- Direct calculation: The maps are built directly by iterating `motion.bodies`, `rig.links`, `rig.sites` and `rig.coordinates`; no curve evaluation occurs.
- Solving: No coordinate or target is solved and no simulator or fallback is used.
- Decomposition: The result separates bodies, per-body links, per-body sites and per-body coordinate groups exactly matching the motion structure.
- Bounds: Index values are exact array indices; duplicate names simply overwrite in order as the stored motion defines.
- Simplification: Each list is traversed once and coordinate grouping uses one map lookup per coordinate.
- Approximation: No numeric approximation or interpolation occurs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`index` is a pure one-pass lookup builder with no cache beyond the returned maps; callers reuse the returned maps instead of searching names per frame, and nothing is retained between calls.

- satisfied: true
