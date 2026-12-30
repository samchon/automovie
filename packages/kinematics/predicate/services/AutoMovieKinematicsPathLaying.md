# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.admitLink

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes continuous three-valued link-crossing admissibility (`"open"`, `"undecided"`, or `"refused"`) over a time domain by intersecting certain/possible reach/control spans and complementing proven blocked and unresolved undecided bracket spans via `src/internal/path-laying/admitLinkWindow.ts`. Contains no motion-, action-, character-, or rig-specific branches. Operates solely on interval spans and `crossingSeconds` with zero timestamp sampling; `src/services/AutoMovieKinematicsPathLaying.test.ts` verifies open/undecided/refused verdicts, exact inclusive duration boundaries (#8813), non-finite `blocked`/`undecided` fail-closed handling, `possibleOpen` bracket selection, and `N = 16` vs `2N = 32` linear span-read scaling (full suite previously passed across 935/935 Kinematics files and 6,391/6,391 tests; updated `admitLinkWindow.ts` and expanded tests passed 24 earlier checks).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Rejects invalid domains, negative/non-finite `crossingSeconds`, corrupt `blocked` spans, and empty `possibleAvailable` immediately with the frozen `REFUSED` constant, skips undecided merging when `undecided` is empty and `possibleOpen` is undefined, and scales linearly in span reads from `N = 16` to `2N = 32` (`AutoMovieKinematicsPathLaying.test.ts`, previously passed).
- Direct calculation: reviewed and applied. Uses exact sorted-interval clipping, linear-time merging (`mergeSortedIntervals`), and linear-time set subtraction (`subtractIntervals`) with zero timestamp sampling or search.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `admitLink`.
- Decomposition: reviewed and applied. Separates certain-availability subtraction from possible-availability subtraction and measures `longestCertain`/`longestPossible` before duration filtering.
- Bounds: reviewed and applied. Uses exact inclusive crossing duration comparison (`end - start >= crossingSeconds`) with no excess epsilon and fail-closed semantics on non-finite or undecided brackets (`AutoMovieKinematicsPathLaying.test.ts`).
- Simplification: reviewed and applied. `src/internal/path-laying/admitLinkWindow.ts` freezes `REFUSED` along with its arrays, reuses `possibleSpans` directly for `certainSpans` when `mergedUndecided.length === 0`, and computes `certainSpans = subtractIntervals(possibleSpans, mergedUndecided)` directly when `mergedUndecided.length > 0` without re-merging `mergedBlocked` or repeating blocked subtraction (previously checked).
- Approximation: reviewed and not applicable. Exact interval set algebra with conservative fail-closed handling of undecided brackets.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses the frozen shared `REFUSED` constant for immediate rejections, subtracts `mergedUndecided` directly from `possibleSpans` without repeating `mergedBlocked` work, and uses no global caches or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsPathLaying.test.ts` previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Constructs a spatial path (`place`, optional `attitude`, arc-length `metres`, `passes`, `corners`, and `farthest`) over parameter `[0, 1]` for point courses, route courses, surface courses, ground-height projections, and free-end transfers via `src/internal/path-laying/layWay.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates tolerance settling to `settleTolerance`, geometry queries to `@automovie/geometry`, and arc-length integration to `measureWay`; `src/services/AutoMovieKinematicsPathLaying.test.ts` tests point splines, routes, surfaces, grounds, keyed/along attitudes, free ends, timed multi-corner `turnInPassing`, subnormal spans, overflow refusal, scale invariance across `0.01`, `1`, and `1000`, and edit/restore parity. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local results included 4/4 selected passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Short-circuits free-end ways directly via `layFreeEnd`, skips `followHeights` when `heights` is null, skips attitude fitting when `attitude.type === "free"`, and skips `openCorners`/`turnInPassing` when `turns.length === 0`; `a still keyed frame needs no bend or approximation even on a subnormal squared span` bounds key rotation reads at 4 and 32 keys, and `AutoMovieKinematicsPathLaying.test.ts` verifies plain free-attitude courses skip height and attitude passes with edit/restore parity (previously passed `4/4`).
- Direct calculation: reviewed and applied. Constructs Hermite point splines, straight/arc route pieces, unrolled surface geodesics, and free-end ease curves directly from declarations without simulation.
- Solving: reviewed and applied. Uses spline/surface/height fitting and adaptive subdivision only where curved surfaces, ground heights, or attitude alignment cannot be written in a single closed-form cubic, returning `undecided` when binary64 overflow or extreme intervals prevent certified representation (`a short excursion smaller than a position step cannot certify the distance budget`, `a clock too short even for finite acceleration gives a finding`).
- Decomposition: reviewed and applied. Separates spatial laying (`layCourse`), ground-height following (`followHeights`), corner opening (`openCorners`), attitude turning (`turnAlong`/`keyTurns`), and arc-length measurement (`measureWay`), deferring speed-dependent bank to `PathPlaying`.
- Bounds: reviewed and applied. Uses settled `tolerance.distance` and `tolerance.angle` for corner detection, height fitting, attitude fitting, and `measureWay`, and checks binary64 overflow (`AutoMovieGeometryMath.overflowsBinary64`) before returning.
- Simplification: reviewed and applied. `src/internal/path-laying/layWay.ts` and `remapPart.ts` accept `ArrayLike<number>` directly (eliminating `[...attitude.times]`/`[...attitude.coefficients]` spreads and per-component `.slice()` allocations), `turnInPassing` replaced linear `corners.some((one) => one.at === at)` with `cornerAts.has(at)` (`Set`), and `layFreeEnd`/`laySurface`/`turnAlong` reuse the frozen `HALF_EASED_STEP` constant (`easedStep(0.5)`). Skipping `measureWay` on routes was reviewed and rejected because `complete` must build the exact per-knot cumulative arc-length `Float64Array` (`metres`) of the laid cubic curve `curve` (including any height projection or cubic arc approximation). Earlier checks passed (4/4 selected).
- Approximation: reviewed and applied. Surfaces, heights, and attitudes are fitted within `tolerance.distance`/`tolerance.angle`, falling back to `undecided` findings and exact short-leg quadratic/warning fallbacks when cubic coefficients overflow (`a short Hermite leg keeps both clock edges and the following hold`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares the spatial parameterization and `metres` lookup table once before timing and playback, passes `attitude` typed arrays directly into `remapPart`, avoids re-copying `times`/`coefficients` in `curveOf` when already `Float64Array`, uses no global caches or `WeakMap`, requires zero playback solves, and preserves exact edit/restore parity (`AutoMovieKinematicsPathLaying.test.ts` previously passed `4/4`; the full suite previously passed).

- satisfied: true
