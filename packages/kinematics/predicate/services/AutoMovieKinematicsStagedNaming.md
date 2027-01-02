# src/services/AutoMovieKinematicsStagedNaming.ts#AutoMovieKinematicsStagedNaming.bodies

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bodies` delegates to `nameStagedBodies` (`src/internal/staged-motion/nameStagedBodies.ts`), which maps each sampled body's links, coordinates and loose-part boxes to rig names. It is a generic naming/formatting pass independent of actions or rigs, uses only Interface data and `linkFrame`, and performs no gravity, mass, equilibrium or simulation calculation (loose boxes are just min/max over supplied points).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only bodies present in the sample are processed; absent bodies become `null` without frame/point boxing, and no physics work exists.
- Direct calculation: Link frames come directly from `linkFrame`, coordinate values from the sample, and loose boxes from a single linear min/max scan of the given points.
- Solving: No coordinate or target is solved; no dynamics or physics fallback occurs.
- Decomposition: Work is per body and per link/loose part; records preserve body and rig order and handle `__proto__` safely.
- Bounds: Min/max are exact over finite supplied point triples; an empty loose part returns the origin box with zero points.
- Simplification: Coordinates expose the stored value directly and loose parts expose only their bounding box, not thousands of points.
- Approximation: Boxes are exact bounds of the supplied points; no motion interpolation is performed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bodies` prepares only local record maps for the supplied sample and keeps no state or cache; every call reads the given `staged` sample directly.

- satisfied: true
