# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`lay` delegates to `layBases` (`src/internal/least-work/layBases.ts`), which orders root dependencies by `rootBodies`, lays each body through `layBody` and `readBases`, and lowers phase-pose recipes through `fitPhasePose` (`src/internal/animator/fitPhasePose.ts`) with closed-form `solveTwoBoneIK`, `solveAimIK`, `softminCeiling`, and `warpApproachCubic`. It is generic over actions, bodies, and rigs, uses only Geometry and Interface alongside Kinematics helpers, and performs zero mass, gravity, equilibrium, or dynamics simulation: `layBases` no longer constructs `prepareWeights`, and `placeFrame`/`resolveFrame` reject `mass` and `loose` frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: `layBases` skips undemanded bodies with `skippedPiece`, builds only demanded coordinate sets and transitive root dependencies, and runs zero mass, gravity, volume, equilibrium, or unrequested collision work.
- Direct calculation: Authored keys are laid directly by `layTrack`/`layRoot`, phase-pose recipes are lowered by `fitPhasePose` with closed-form two-bone IK (`solveTwoBoneIK`) and aim IK (`solveAimIK`), and ramp blending uses `warpApproachCubic`.
- Solving: Only unmet geometric limb and aim targets are solved at authored keys and adaptive midpoints by `fitPhasePose`/`solveTwoBoneIK`/`solveAimIK` within rig joint limits, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Bodies are topologically ordered by root-frame dependencies (`rootBodies`), and coordinates and couplings follow separately through `followCouplings`; each body is laid once.
- Bounds: `layTrack` uses declared tolerance and time limits with midpoint checks; `fitPhasePose` refines planted-chain drift against `0.25 * tolerance^2` and stops at depth 4 or `minDt = 2 * tolerance.time`, reporting conflicts or open intervals without relaxing tolerances.
- Simplification: `fitPhasePose` resolves each chain once per call into a request-local `chains` map, shares link sweeps, uses closed-form law-of-cosines rather than iteration for two-bone chains, and writes only used tracks.
- Approximation: Cubic Hermite, `warpApproachCubic`, and quintic inertialization bound entry and release error, while `fitPhasePose` reports open or unsupported fits; tolerance-driven midpoint splitting bounds planted drift.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`layBases` orders and builds each body's curves once per call before playback, and `solveTwoBoneIK` (`src/internal/animator/solveTwoBoneIK.ts`) keeps zero module-level cache or shared scratch (`RESOLVED_CHAIN_CACHE` and `Q_SCRATCH` removed; `stepLinkFrame` reuses a caller-owned per-call scratch buffer and `fitPhasePose` shares a request-local `IResolveContext` and per-call `chains` map). Repeated lays agree identically with a fresh compilation without cross-request state.

- satisfied: true

# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.revise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`revise` delegates to `layBases` (`src/internal/least-work/layBases.ts`) with a `writeKeyed` writer (`src/internal/least-work/writeKeyed.ts`) that reuses matching prior keyed pieces. It shares the same generic, pure-kinematic base-laying and phase-pose path as `lay`, with zero `prepareWeights` construction and with `mass`/`loose` frames rejected in `placeFrame`/`resolveFrame`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: `writeKeyed` reuses prior tracks only by matching name, kind, knots, and fit tolerance, and `layBases` skips undemanded bodies with zero mass, gravity, volume, equilibrium, or unrequested collision work.
- Direct calculation: Authored keyed tracks and phase-pose recipes are computed directly by `layTrack`/`layRoot`/`fitPhasePose`, and `knotCurve` writes or reuses exact keyed cubic tracks.
- Solving: `fitPhasePose`/`solveTwoBoneIK`/`solveAimIK` solve only unmet geometric IK targets within rig limits, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Dependency ordering and per-body laying match `lay`, while `writeKeyed` matches reused pieces independently per name and order.
- Bounds: `knotCurve` checks fitted curves against the declared tolerance and reports unsupported intervals; `fitPhasePose` applies the same depth and tolerance stopping bounds without relaxing tolerances.
- Simplification: Matching prior keyed curves avoids rewriting unchanged tracks across edits and undo, and equal passes are shared where permitted.
- Approximation: Keyed fits and phase-pose cubic and quintic blends carry tolerance-bounded error; open intervals remain explicitly reported by `fitPhasePose`/`knotCurve`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`revise` performs explicit caller-supplied incremental reuse: `writeKeyed` reuses only exact matching prior knots from the supplied `before` edition while `layBases` recomputes changed bodies and produces results and findings agreeing with a fresh `lay`. `solveTwoBoneIK` retains no module-level cache or scratch, keeping `revise` stateless across requests.

- satisfied: true
