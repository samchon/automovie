# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates where a rolling site stands relative to its contact partner at a single instant (`src/internal/surface-rolling/placeRolling.ts`), diagnosing missing movement or flat-on-flat unrollable pairs and returning the contact placement without modifying trajectories. Contains no motion-, action-, character-, or rig-specific branches. Delegates surface pairing to `seePair` and round contact placement to `placeRound`. Verified across `src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (including off-center ball site, second-order independence, missing movement diagnosis, two flat surfaces, scale/orientation invariance, and `prepared rolling reads a pinned neighbourhood once and drops it on replacement and undo`) and `src/internal/surface-rolling/rollBody.test.ts` (`pinned tread` split cuts `[0, 2]` and `[0, 0.45, 1.25, 2]`) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Fails early before placement when `seePair` reports an unsupported or flat-on-flat surface pair, and reads only the requested instant. Internal `placeRolling.prepare()` (wired through `prepareSolvePlan.ts` -> `solveSecond.ts` -> `rolledAt.ts`, the sole multi-instant caller in the workspace) caches `seePair` per statement for one staging and clears its `pairs` map automatically whenever `source !== props.staging` (`8` and `16` queries, replacement, and undo verified with `visits - prior === 1` in earlier testing).
- Direct calculation: reviewed and applied. Computes contact placement directly from the two surface frames via `placeRound` with zero trajectory integration or simulation.
- Solving: reviewed and not applicable. Zero iterative trajectory solves or simulations run inside `place`.
- Decomposition: reviewed and applied. Separates single-instant contact placement (`place`) from trajectory-wide rolling (`roll`) and velocity/slip queries (`prepareTouch`).
- Bounds: reviewed and applied. Uses surface geometry tolerances inside `placeRound` without arbitrary iteration caps.
- Simplification: reviewed and applied. `placeRolling.prepare()` reuses `seePair` and pinned loose neighborhoods once per staging in `prepareSolvePlan` -> `rolledAt`, and monorepo caller scan confirms zero direct multi-instant external callers of public `AutoMovieKinematicsSurfaceRolling.place` (earlier checks, 6,391/6,391 tests).
- Approximation: reviewed and not applicable. Exact surface-contact geometry evaluation via `placeRound`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `seePair`, `placeRound`, and `placeRolling.prepare()` (automatically invalidated on staging replacement and undo, verified in `AutoMovieKinematicsSurfaceRolling.test.ts` for `8` and `16` queries, `visits - prior === 1`) with no global caches or `WeakMap`, zero external repeated-caller duplication, and zero playback solves (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.prepareTouch

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares a reusable per-sample reader (`src/internal/surface-rolling/prepareTouching.ts`) that evaluates the contact point, rolling velocity, and tangential slip of two touching surfaces, including rigid pin support for loose sheet and volume rolling sites via `pinSurface` (`@automovie/geometry` `followLooseSite` + `placeLooseSite` with same-carrier neighborhood and explicit rotated pins while rejecting free neighbors, mixed carriers, `joints`/`cord`, `breaks`/`weaker`, or cut loose parts). Contains no motion-, action-, character-, or rig-specific branches. Delegates pair analysis to `pairSurfaces`, `meetRound`, `standTouch`, `placeCarried`, and `pinSurface`. Verified across `src/internal/surface-rolling/prepareTouching.test.ts` (`two spheres follow the instantaneous tangent at any speed in either order` at `[2000, -1, 10, 2000]`), `src/services/AutoMovieKinematicsSurfaceRolling.test.ts`, and `src/internal/surface-rolling/rollBody.test.ts` (`a pinned tread reads slip in both orders with moving support %s`, `pinned tread`, `free neighbour`) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Hoists `pinSurface` and surface reader dispatch (`a.type === "loose"`, `b.type === "loose"`) once during `prepareTouch` instead of per sample (`prepareTouching.test.ts` verifies `rig.sites` is read once across 8 samples, previously passed `72/72`), checks `distSq` directly in `passLoose`, and in `pinSurface.ts` sweeps only the ancestor closure of `link` when `fixed.at` is omitted.
- Direct calculation: reviewed and applied. Evaluates contact-point migration analytically in closed form for two exact families: (1) flat planes (`!touch`) across all vertices, ties, and tilted discs (`lean > 1e-12` using exact `dAcross`/`dRim` derivatives), and (2) sphere-on-sphere contacts (`pair.underRadius !== undefined && over.points.length === 1 && !over.disc`) using the closed-form instantaneous tangent rate `subtract(velocity, scale(tangent, over.radius / span))` (verified at `2000 m/s` to `< 1e-10` slip and `< 1e-9` along error in `prepareTouching.test.ts`).
- Solving: reviewed and not applicable. Evaluates contact kinematics directly per sample without iterative solving or simulation.
- Decomposition: reviewed and applied. Splits one-time pair binding (`prepareTouch`) from per-sample evaluation (`(sample) => ...`).
- Bounds: reviewed and applied. For non-sphere curved-on-curved contacts (curved non-sphere under-surface or disc-on-curved), `prepareTouching.ts` uses adaptive step-halving Richardson centered differencing with explicit residual error certification and `kind: "undecided"` fail-closed refusal when curvature or ridge discontinuities prevent convergence (`prepareTouching.test.ts` verifies 100:1 curvature-ratio cylinder-on-sphere across `0.5`, `50`, and `500 m/s`, previously passed `72/72`).
- Simplification: reviewed and applied. Analytic flat-plane and sphere-on-sphere branches avoid extra contact evaluations, `pinSurface.ts` sweeps only ancestors of `link` when `fixed.at` is omitted and writes `places[3 * slot .. +2]` directly without temporary arrays, and `prepareTouch` binds `rig.sites` once across repeated samples (`72/72` previously passed).
- Approximation: reviewed and applied. Flat-plane and sphere-on-sphere branches are exact closed forms; the non-sphere curved-on-curved branch uses Richardson step-halving with explicit residual error certification and fail-closed `undecided` refusal on non-convergence (verified at 100:1 curvature ratio across `0.5/50/500 m/s` in `prepareTouching.test.ts`, `72/72` previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares pair pinning (`pinSurface` with ancestor-only `skip` sweep and direct `places` writes) and reader dispatch once per `prepareTouch` call (`rig.sites` read once across 8 samples) with no global caches or `WeakMap`, zero playback solves, and certified Richardson error control (`prepareTouching.test.ts`, `72/72` passed across all 7 rolling files in earlier testing).

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Discovers rolling-contact entries and driven/led degrees of freedom (`spin`, `steer`, `shifts`, `turns`) for a body from the staging's declared rolling relations and stated curves (`src/internal/surface-rolling/readRolling.ts`), including rigid-pinned loose sheet/volume sites via `pinSurface`/`seePair`/`findSpin` while rejecting free neighbors or mixed carriers with `unsupported`. Contains no motion-, action-, character-, or rig-specific branches. Verified across `src/services/AutoMovieKinematicsSurfaceRolling.test.ts` and `src/internal/surface-rolling/rollBody.test.ts` (`pinned tread`, `free neighbour`, `fixed axle`, `support translating`, and non-rolling zero-read skip) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Inspects only statements involving a rolling relation and returns `null` immediately with zero `stated` reads when the statement is not a rolling relation (`AutoMovieKinematicsSurfaceRolling.test.ts` verifies `statedReads === 0` via `Proxy`, previously passed), and `pinSurface.ts` sweeps only the ancestor closure of `link` when `fixed.at` is omitted.
- Direct calculation: reviewed and applied. Classifies rolling topology (axle, ball, trailer, caster, driven wheel) directly from rig joint structure and surface geometry with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `read`.
- Decomposition: reviewed and applied. Separates rolling-structure discovery (`read`) from trajectory integration (`roll`) so callers can inspect led coordinates before rolling.
- Bounds: reviewed and not applicable. Exact structural classification.
- Simplification: reviewed and applied. `src/internal/surface-rolling/readRolling.ts` populates the `taken` `Set` in one plain loop without intermediate `filter().map()` arrays, and `pinSurface.ts` uses an ancestor-only `skip` mask and direct `places[3 * slot .. +2]` writes.
- Approximation: reviewed and not applicable. Exact structural discovery.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Pure stateless discovery helper with no global caches or `WeakMap`, zero playback solves, and ancestor-only sweep masks in `pinSurface.ts` (`leadsOfRolling.ts` is the sole caller in the workspace; full rolling suites previously passed across 935/935 Kinematics files and 6,391/6,391 tests).

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.roll

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes root and joint rolling corrections over an interval for a body's rolling entries (`src/internal/surface-rolling/rollBody.ts`), handling single-axle fast paths (`rollAxle`), wheels, balls, cubes, trailers, casters, dual-wheel shafts, lift-off/touch-down continuity, and statement handovers without jumps. Contains no motion-, action-, character-, or rig-specific branches. Delegates single-axle rolling to `rollAxle`, pair inspection to `seePair`, spin solving to `findSpin`, section splitting to `listRollSections`/`prepareRollSection`, stepping to `walkRolling`, and Hermite slope calculation to `slopeRows`. Verified across `src/services/AutoMovieKinematicsSurfaceRolling.test.ts`, `src/internal/surface-rolling/walkRolling.test.ts`, and `src/internal/surface-rolling/rollBody.test.ts` (`a retimed accelerating joint takes the same work and keeps its displacement`, `a constant correction has no drift across adjacent representable knots`, wheel-under-hinge steering, nonlinear `walkRolling` work counts, and pinned-tread split cuts) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Immediately returns `{ success: true, value: { corrections: [] } }` when `entries.length === 0 || leads.length === 0`, and takes the closed-form single-axle fast path `rollAxle` when `entries.length === 1 && leads.length === 1 && taken.length === 0` over `[begin, end]` (`fixed axle` checks `reads <= 8`; `72/72` passed across all 7 rolling files in earlier testing).
- Direct calculation: reviewed and applied. Uses `rollAxle` to integrate single-axle wheel spin directly from path arc length over radius without stepping whenever eligible.
- Solving: reviewed and applied. Uses tolerance-driven adaptive Ralston RK2 stepping (`walkRolling`, `findSpin`, `slopeRows`) only when non-holonomic steering, trailers, casters, multi-wheel shafts, balls, or taken constraints prevent closed-form axle integration.
- Decomposition: reviewed and applied. Splits rolling intervals at statement/contact cuts (`rollingCuts`, `listRollSections`) and separates fixed-pose rolling (`placeFixed`) from general adaptive stepping (`walkRolling`).
- Bounds: reviewed and applied. Adaptive Ralston RK2 stepping (`TURN = 1/16`, `MAX_TURN = 0.5`) with midpoint quadratic chord-departure refinement (`changing`) and heading-trail refinement bounds subdivision by binary64 representability (`half > second && half < end`), and when binary64 representability halts subdivision before meeting `turnBudget` on either unsteered or steered loops, `walkRolling.ts` returns an explicit `undecided` result wired in `rollBody.ts` to emit a `kind: "undecided"` finding and fail closed with empty corrections while converged adjacent-float steps still pass (`walkRolling.test.ts` 7/7, `rollBody.test.ts` 18/18, total `72/72` previously passed).
- Simplification: reviewed and applied. `rollAxle` handles single-axle wheels in closed form, `rollBody.ts` caches `readRoller(staging, statement)` in a call-local `rollers` `Map` when `asked.length > 1`, `walkRolling.ts` eliminates fixed-rate oversampling on slow/long rolls (`counts[1] === counts[2]` across `8 s` and `16 s` retimings and `policy.moves < tight.moves`), `readRolling.ts` uses direct 0/1/2-element arrays and O(1) spin/steer checks, and `slopeRows.ts` uses Newton's divided differences so constant corrections produce exact zero slopes across adjacent representable knots `[1, 1 + Number.EPSILON, 2]` (`72/72` previously passed).
- Approximation: reviewed and applied. Adaptive Ralston RK2 stepping with `changing` chord-departure checks, heading-trail refinement, Newton divided-difference Hermite slopes, and explicit binary64 representability-floor `undecided` fail-closed refusal certify scale- and tempo-invariant accuracy (`72/72` passed across all 7 rolling files in earlier testing).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Threads prepared `pieces`, `entries`, `leads`, and `taken` explicitly into `rollAxle`/`walkRolling` with call-local `rollers` caching and no global caches or `WeakMap`, zero playback solves, and explicit `undecided` fail-closed handling at the binary64 representability floor (`72/72` passed across `rollBody`, `AutoMovieKinematicsSurfaceRolling`, `prepareTouching`, `walkRolling`, `lagBehind`, `tieFreedoms`, and `rollingCuts` in earlier testing).

- satisfied: true
