# src/physics/dynamics/AutoMovieGeometryGravity.ts#AutoMovieGeometryGravity.down

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`down` returns a new world vector `{ x: 0, y: -STANDARD_GRAVITY, z: 0 }` from `src/internal/physical-gravity/STANDARD_GRAVITY.ts`, expressing standard gravity along canonical -Y. It accepts no input and supplies one gravity law for every solver and model default; no shape or mass is calculated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the gravity vector in m/s² is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The returned magnitude is the same constant exported as `STANDARD`, so vector and scalar law cannot diverge.
- Numerical decisions: The value is the defined exact standard constant 9.80665 with -Y sign and exact zero X and Z.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function allocates a fresh vector per call and reads one shared constant; no mutable state or hidden cache is kept.

- satisfied: true
