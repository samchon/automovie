# src/services/AutoMovieKinematicsPoseJoining.ts#AutoMovieKinematicsPoseJoining.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`join` delegates to `joinPoses` (`src/internal/pose-joining/joinPoses.ts`), which turns solved poses at ordered knots into cubic pieces using `readPoseState`, `settleEnd`, `subtractBase` and `AutoMovieKinematicsTreeSweep.sweep` for shared link frames. It is generic over rigs, motions and holders, uses only Geometry/Interface helpers, and computes no gravity, mass, equilibrium or simulation (the sweep requests only links/velocities, never `want.mass`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only asked unknowns and bodies present in the knots are processed; base subtraction and holder placement are computed once per knot/unknown group, with no physics work.
- Direct calculation: Each piece is the direct cubic Hermite through the knot values/rates (`joinPoses`); corrections subtract the base curve directly.
- Solving: No pose is solved here; knots are already solved inputs, and no dynamics simulation or physics fallback is used.
- Decomposition: Knots are ordered and deduplicated; unknowns are independent except shared holder link frames, grouped in `carried` and cached per pose/link.
- Bounds: The cubic error is bounded by `h^4/384` times the fourth derivative; findings report dropped/duplicate knots and holder fallbacks, not a tolerance relaxation.
- Simplification: `sharedPlacement` reuses one sweep per carrier link across multiple unknowns, and base correction sum keeps one cubic per piece.
- Approximation: Cubic Hermite interpolation with exact endpoint values/rates has the stated fourth-order error bound; attitude values in quaternion components are summed without reinterpreting them as an even turn.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`join` prepares knot/index maps and shared link sweeps once per call and holds no module-level state. It lets `PoseSolve` reuse each solved pose across unknowns and passes resulting curves to the caller's base layer, avoiding re-solving between knots; repeated calls on the same inputs produce the same curves.

- satisfied: true
