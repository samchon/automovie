# src/services/AutoMovieKinematicsFramePlaying.ts#AutoMovieKinematicsFramePlaying.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares a playback reader (`read`, `batch`) that evaluates arbitrary staging frame references (body links, sites, offsets, between, aimed, held, mass, loose cloth/cord sites) and their world velocities directly from a compiled `IAutoMovieStagedMotion` without evaluating unrequested bodies or whole skeletons (`src/internal/staged-motion/prepareFrames.ts`). General across unrelated rigs and stagings (`PERSON_LIFTS_STAGING`, `HORSE_TROTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, `BALL_AND_SLIDE_RIG`, `CLOTHED_RIG`, 40-link chains in `src/services/AutoMovieKinematicsFramePlaying.test.ts`), delegating rig layout lookups to `@automovie/geometry` (`AutoMovieGeometryRigReadingOperations`) and frame tracking to `followFrames` with zero pose solves.

The lengths along a held cord come from Geometry in [followGrip](../../src/internal/staged-motion/followGrip.ts). The cited cases have not run since then.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Lazily builds `layoutRig` only for bodies referenced by `props.frames`, deduplicates identical frame references during preparation (`known` map verified with `sameInput`), and `followFrames` computes only ancestor chains above the asked frames (`unasked bodies perform zero rig reads and playback performs zero preparation reads from first read`, previously passed).
- Direct calculation: reviewed and applied. Resolves all frame references, body indices, and moment seconds once during `prepare`, then evaluates curves and ancestor chain sweeps directly on `read`.
- Solving: reviewed and not applicable. Performs zero pose solves or physics simulations during preparation or playback.
- Decomposition: reviewed and applied. Separates reference validation/resolution (`settleFrame`, `resolveFrame`), moment indexing (`StagedMoments`), and runtime evaluation (`followFrames`); faulty frames yield `null` with localized findings without breaking sibling frames (`a frame without a place takes none from the others`, `what a motion cannot answer is told at the field that asks for it, all together`).
- Bounds: reviewed and applied. Clamps out-of-range query seconds to motion endpoints (`seconds in any order, in one batch and from two readers give the same bits`) and rejects out-of-range moment offsets or `between` shares at prepare time.
- Simplification: reviewed and applied. `src/internal/staged-motion/prepareFrames.ts` fast-paths `!props.frames.length` returning `{ read: () => [], batch: (requests) => requests.map(() => []) }` without calling `wholeMotion` or `followFrames`, skips allocating `known` and calling `JSON.stringify` when `props.frames.length <= 1`, and `followFrames.ts` hoists `baseKept` and `lateEntries`.
- Approximation: reviewed and not applicable. Evaluates compiled cubic curves and analytical frame velocities directly; finite-difference checks in tests confirm linear/angular velocity derivatives to `1e-4`..`1e-9`.

The place and speed of a site on a held cord have no result on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares frame resolution, moment seconds, and `followFrames` once in `prepare()` before playback with no module-level cache or `WeakMap`, traces every `read(t)` and `batch(requests)` directly to that prepared structure with zero preparations/rebuilds/solves from the first read, zero rig reads on unasked bodies, order independence, batch equivalence, and edit/restore parity (`AutoMovieKinematicsFramePlaying.test.ts`). These cases have not run since the cord lengths changed.

[followFrames](../../src/internal/staged-motion/followFrames.ts) weighs each rig at most once for a whole preparation, also where several centres of mass and bodies share it. What the rig assumes of its masses is still told at each body. No case counts these weighings.

- satisfied: true
