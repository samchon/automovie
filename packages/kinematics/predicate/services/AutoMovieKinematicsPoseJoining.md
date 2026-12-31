# src/services/AutoMovieKinematicsPoseJoining.ts#AutoMovieKinematicsPoseJoining.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Joins solved poses (`knots`) and optional `nothing` fade ends into piecewise cubic `IAutoMovieResolvedPieces` curves (either as a whole movement or as additive corrections over `base`) via `src/internal/pose-joining/joinPoses.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates cubic writing and piece lookup to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.{writeCubicPiece,locateCurvePiece}`) and base indexing to `findPieces.prepare`. `src/services/AutoMovieKinematicsPoseJoining.test.ts` verifies exact cubic reproduction, O(h^4) Hermite error decay on sine curves, base correction indexing across 16 and 32 pieces, fade optimality, edit/restore parity, and multi-rig joining across `EXCAVATOR_DIGS_STAGING`, `SIX_LEGGED_RIG`, `FOUR_LEGGED_RIG`, and `GROUND_RIG` (previously passed; the earlier Kinematics suite passed 935/935 files and 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Writes curves only for requested `unknowns` (leaving unselected coordinates `null`), indexes `base` pieces once (`a correction indexes %i pieces of another body once` bounds unrelated-body reads to `[count, 2 * count]` for 16 and 32 pieces), and shares `readPoseState` between `after` and `before` whenever `knot.before === null` (`shared`).
- Direct calculation: reviewed and applied. Writes cubic Hermite coefficients in closed form (`writeCubicPiece`) and uses direct coefficient subtraction (`cancelBelow`) when holding a joint limit constant over a base cubic so no second Hermite fit introduces outward acceleration, with zero iterative solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `join` (interval error checking and knot insertion belong to callers).
- Decomposition: reviewed and applied. Processes each body in `unknowns` independently, separates holder lookup (`findPoseHolder`), base subtraction (`subtractBase`), quaternion hemisphere alignment (`faceAlike`), and per-channel curve writing.
- Bounds: reviewed and not applicable. Exact cubic Hermite construction through knot values and rates; JSDoc states the `h^4 / 384` fourth-derivative remainder and quaternion-sum rate distortion bounds.
- Simplification: reviewed and applied. `src/internal/pose-joining/joinPoses.ts` and `readPoseState.ts` lazily index `pose.bodies` into per-pose `Map<number, IBody>` maps (`bodyAt`) when `unknowns.length > 1` (eliminating `O(unknowns * knots * bodies)` linear `.find` scans) and fill `times` directly into a `Float64Array` without an intermediate `states.map(...)` array (previously passed).
- Approximation: reviewed and applied. Piecewise cubic Hermite interpolation matches every knot value and rate exactly (`a knot keeps the rate and the place of each side`), with O(h^4) error decay between knots (`the error of a sine falls with the fourth power of the step`) and exact cancellation (`cancelBelow`) at stationary joint stops; callers decide whether to insert more knots.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[joinPoses](../../src/internal/pose-joining/joinPoses.ts) groups held roots by carrier. For two or more bodies present in the same solved pose it asks TreeSweep for the union of their carrier links, then keeps only seven frame and six velocity entries per link. Distinct poses on the two sides of a knot have distinct entries. [readPoseState](../../src/internal/pose-joining/readPoseState.ts) retains its individual read for one dependent, a missing carrier, or a grouped sweep with findings. This preserves the original order of diagnostics. The holder branches use forward kinematics on the supplied pose. They perform no search for a new pose.

[findPieces](../../src/internal/pose-joining/findPieces.ts) indexes a fixed piece list within the join. Ordered endpoints permit binary search. Overlaps with non-monotone endpoints use an input-order scan within the body. A new join cannot inherit an old index from a changed interior piece. The earlier base-lookup cases do not measure the new combined holder sweep.

Prepares `below = findPieces.prepare(base)` once per `join` call, shares the `times` `Float64Array` across `place`, `attitude`, and all coordinate curves of each joined body, reuses `after`'s holder sweep for `before` when `knot.before === null`, and uses no global caches or `WeakMap`. `src/services/AutoMovieKinematicsPoseJoining.test.ts` (`a root that is stated in another frame below keeps its movement, and its joints are corrected`) verifies edit/restore parity against fresh calls (previously passed).

- satisfied: true
