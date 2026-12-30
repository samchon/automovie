# src/services/AutoMovieKinematicsReach.ts#AutoMovieKinematicsReach.bound

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes conservative lower and upper distance bounds (`least`, `most`) and maximum orientation turn (`turn`, degrees) between two fixed frames on one rig over all admitted values of `free` coordinates via `src/internal/reach/chainBetween.ts` and `boundChain.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates forward link sweeps to `sweepFrames`, vector rotation to `@automovie/geometry` (`AutoMovieGeometryRotationVectorOperations.turnVector`), and interval triangle-inequality propagation to `extendReach`; `src/services/AutoMovieKinematicsReach.test.ts` tests `EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, `TWO_LEGGED_RIG`, `BALL_AND_SLIDE_RIG`, single hinges against the law of cosines, measured ball borders, 200 random poses per rig across all link pairs, 24-link off-chain zero-read isolation, and locked-joint edit/restore parity. Full `AutoMovieKinematicsReach.test.ts` passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests) and updated `chainBetween.ts` passed earlier local checks (7/7 tests passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Builds `up`, `down`, `skip`, and `common` first and populates `posed` only for links on the swept chain so off-chain links and coordinates perform zero reads (`AutoMovieKinematicsReach.test.ts` verifies `0` off-chain coordinate and value reads via a 24-link Proxy branch, previously passed `7/7`).
- Direct calculation: reviewed and applied. Uses exact law-of-cosines / triangle-inequality interval propagation (`extendReach`) along the chain between `from` and `to` in a single pass without iterative pose solving or sampling.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `bound`.
- Decomposition: reviewed and applied. Walks only the minimal tree path from `from.link` up to the lowest common ancestor `common` and down to `to.link`, merging co-located rotational axes at the same centre into one `IReachPoint`.
- Bounds: reviewed and applied. Widens `[least, most]` conservatively by `WIDENING * lengths` (~4,000 ULPs) and clamps `least >= 0` and `turn <= 180` so every admitted pose is enclosed (`no pose lies outside of the bounds, in either direction`).
- Simplification: reviewed and applied. `src/internal/reach/chainBetween.ts` finds `common` in O(depth) via `skip`, populates `posed` only on chain links, eliminates `.slice().reverse()` copies by iterating upward joint steps backward in place, and hoists `out = new Float64Array(3)` outside `place` (previously checked `7/7`).
- Approximation: reviewed and applied. Conservative interval enclosure (Moore, Kearfott, and Cloud, Ch. 3): guarantees no false impossibilities (`least <= true <= most`) while allowing a pose inside the interval to still be unreachable, so downstream solvers fall back to `PoseSolve` whenever a target falls inside `[least, most]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `sweepFrames`, `linkChain`, `readReachJoint`, and `extendReach` with no global caches or `WeakMap`, supports caller-scoped wrapping via `AutoMovieKinematicsPoseSolve.IProps.boundReach`, populates `posed` strictly on chain links (`0` off-chain reads in `AutoMovieKinematicsReach.test.ts`), and preserves locked-joint edit/restore parity (previously passed `7/7`, with 935/935 files and 6,391/6,391 tests passing across Kinematics), requiring zero playback solves.

- satisfied: true
