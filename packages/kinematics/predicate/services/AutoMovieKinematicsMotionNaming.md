# src/services/AutoMovieKinematicsMotionNaming.ts#AutoMovieKinematicsMotionNaming.index

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds name-to-index lookup maps (`bodies`, per-body `links`, per-body `sites`, and per-body `coordinates` grouped by joint/channel `of` ID in axis order) for an `IAutoMovieStagedMotion` (`src/services/AutoMovieKinematicsMotionNaming.ts`). General across unrelated rigs and stagings (`PERSON_LIFTS_STAGING`, `HORSE_TROTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, `BALL_AND_SLIDE_RIG`, `SIX_LEGGED_RIG`, `CLOTHED_RIG` in `src/services/AutoMovieKinematicsMotionNaming.test.ts`), with no rig-specific branches and zero solves. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Indexes only the bodies, links, sites, and coordinates present in `props.motion`, and subsequent lookups perform zero reads on `props.motion` (`indexed maps require zero motion reads after preparation and preserve edit/restore parity`, previously passed).
- Direct calculation: reviewed and applied. Single linear pass over bodies, links, sites, and coordinates into `Map` instances (`O(B + L + S + C)`).
- Solving: reviewed and not applicable. Pure indexing with zero solving or simulation.
- Decomposition: reviewed and applied. Keeps separate maps per namespace (`bodies`, `links`, `sites`, `coordinates`) so consumers look up by entity type in O(1).
- Bounds: reviewed and not applicable. Bounded linearly by rig table lengths.
- Simplification: reviewed and applied. `src/services/AutoMovieKinematicsMotionNaming.ts` populates `bodies`, `links`, and `sites` `Map`s directly in a plain `for` loop (`numbers()`) without allocating intermediate `[id, number]` tuple arrays (previously checked).
- Approximation: reviewed and not applicable. Exact string-key indexing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares all name lookup tables once before playback in plain loops without intermediate tuple arrays, keeps no global cache or `WeakMap`, performs zero `motion` reads after preparation, and preserves exact edit/restore parity (`AutoMovieKinematicsMotionNaming.test.ts` previously passed).

- satisfied: true
