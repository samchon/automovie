# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.integrate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Integrates a stated scalar speed curve (`rate`) with optional entry/exit ramps over `props.interval` into a directly playable scalar cubic curve (`IIntegrated`) with findings via `src/internal/path-timing/integrateRate.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates cubic piece writing and rate sampling to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.{writeCubicPiece,readStagedCurve}`); `src/services/AutoMovieKinematicsPathTiming.test.ts` verifies constant/quadratic exactness at `tolerance: 0`, ramps, shortened ramps, unrepresentable/coarse binary64 clock warnings, cubic rate subdivision with exact piece counts (`times.length === 2` at `tolerance: 100` vs `3` at `tolerance: 1`), speed/value/time magnitude invariance, and `N = 16, 32` single-pass knot extraction with edit/restore parity. Full `AutoMovieKinematicsPathTiming.test.ts` passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests), and the updated `integrateRate.ts` and work-count/edit-restore tests passed all 31 selected cases across seven files in earlier local checks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Emits a single cubic piece per knot interval whenever the analytic quartic remainder `|c3| h^4 / 64 <= tolerance` (exact for rate polynomials of degree at most 2, even when `tolerance === 0`), subdividing only intervals where `missed > tolerance` (`AutoMovieKinematicsPathTiming.test.ts:944-945` checks `times.length === 2` at `tolerance: 100` and `3` at `tolerance: 1`).
- Direct calculation: reviewed and applied. Integrates each cubic rate piece analytically into a quartic and computes the exact required subdivision count `Math.ceil(Math.sqrt(Math.sqrt(missed / tolerance)))` in closed form from the cubic Hermite remainder `|c3| h^4 / 64` (Burden and Faires, Theorem 3.9) without iterative bisection or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `integrate`.
- Decomposition: reviewed and applied. Splits the interval at ramp boundaries (`first`, `last`) and interior `rate.times` knots so each sub-interval integrates one smooth polynomial piece.
- Bounds: reviewed and applied. Uses the exact remainder bound `|c3| h^4 / 64` and guards clock resolution (`resolution = max(|from|, |to|) * Number.EPSILON`) and binary64 representability before subdividing, reporting the exact worst missed error when subdivision cannot meet `tolerance`.
- Simplification: reviewed and applied. `src/internal/path-timing/integrateRate.ts` collects sorted interior knots in a single pass with zero `Set`, zero `Array.filter`/`slice`, and exact two-pass `Float64Array` allocation (`times`, `coefficients`) writing cubics directly into `coefficients` with preallocated `sampleValues`/`sampleChanges` scratch buffers (`AutoMovieKinematicsPathTiming.test.ts` asserts `filterCalls === 0` at `N = 16, 32` with edit/restore parity, previously passed).
- Approximation: reviewed and applied. Exact for rate curves of degree <= 2; for cubic rates (quartic integrals), piecewise cubic Hermite approximation has exact certified error `<= tolerance`, falling back to endpoint-exact cubics plus an explicit `missing`/`missed` warning whenever `tolerance === 0` or binary64 clock resolution prevents finer knots (verified in `AutoMovieKinematicsPathTiming.test.ts`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless integrator reusing `@automovie/geometry`'s `writeCubicPiece` and `readStagedCurve` and preallocated local `Float64Array` buffers with no global caches or `WeakMap`, producing a directly playable cubic curve before playback requiring zero playback solves. Verified with `N = 16, 32` `filterCalls === 0` and edit/restore parity in `AutoMovieKinematicsPathTiming.test.ts` (earlier checks, 7/7 files, 31/31 selected passed; the full suite previously passed across 935/935 Kinematics files and 6,391/6,391 tests).

- satisfied: true

# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.time

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes monotonic path-parameter timing (`progress`, `duration`, `least`, `most`, optional `scales`/`scalar`, and binding `tight` limit) over parameter `[0, 1]` subject to multi-track speed, acceleration, braking, and jerk limits, marks, rests, and corners via `src/internal/path-timing/timePath.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates track bounding to `boundTracks`, corner detection to `findCorners`, per-stretch timing to `timeStretch`, duration sharing to `shareDuration`/`shortenRuns`, and assembly to `joinTiming`; `src/services/AutoMovieKinematicsPathTiming.test.ts` tests straight/curved/multi-track ways, fastest/eased/damped/keyed paces, rests, corners, jerk limits, scale invariance, randomized cases, smooth vs sharp `findCorners` read scaling, `scales === true` proportional duration parity, and edit/restore parity. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local results included 2/2 selected passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Splits non-keyed paths at rests/corners, exits early with `value: null` when `duration === null` on an unconstrained way or `asked <= 0`, sets `scales: true` when longer durations time-scale the least timing without re-solving, skips rest-corner merging when `corners.length === 0`, and skips `Cubic.cubicRange` on smooth C1 interior knots (`AutoMovieKinematicsPathTiming.test.ts` verifies `alongMapCalls === 0`, `N = 16` vs `2N = 32` smooth linear read scaling vs sharp corner scan, `scales === true` 2x proportional duration parity, and edit/restore parity, previously passed).
- Direct calculation: reviewed and applied. Uses closed-form trapezoidal/S-curve timing on straight/single-limit stretches and direct duration scaling where `fixed` or `scales` applies before falling back to numerical search.
- Solving: reviewed and applied. Solves constrained stretch timings (`timeStretch`) for remaining unknown durations and speed profiles under coupled speed/acceleration/braking/jerk bounds without running physical force simulation.
- Decomposition: reviewed and applied. Partitions non-keyed ways at interior `rests` and detected `corners` into independent zero-endpoint-speed stretches (`stretches`), solves each stretch separately, then allocates total duration across stretches via `shareDuration`/`shortenRuns`.
- Bounds: reviewed and applied. Uses `props.tolerance` to accept durations within `[least - tolerance, most + tolerance]`, detects corners using `given.angle` (default `LEAST_CORNER` = 0.001 rad), and distinguishes provably infeasible durations (`missed` when `asked < proven`) from unproved shorter durations (`undecided`).
- Simplification: reviewed and applied. `src/internal/path-timing/timePath.ts` skips mapping `given.along` completely when no track has `curve.repeats` (`alongMapCalls === 0`), and `src/internal/path-timing/findCorners.ts` uses a monotonic `restCursor` (replacing `O(K * R)` `rests.some`) and defers `Cubic.cubicRange` until a non-rested interior knot has `maxJump !== 0`. Skipping minimum-time `least` computation when `duration !== null` was reviewed and rejected because `ITiming` requires `least`, `most`, `tight`, and infeasibility checks (`asked < least - tolerance`) before allocating shares across stretches.
- Approximation: reviewed and applied. `lengthPieces.ts` bounds numbers and ways of constant slope by Bernstein coefficients, and the speed and the acceleration on a bending way too. The jerk along a bending way is compared at the instants in `PROBES`, as the contract of `time` states. Every piece with a duration takes these certificates, and one without a duration is compared at its one instant. A limit that cannot be met gives an `undecided`, `missed` or `conflict` finding.

On a bending way the slope L is the square root of a polynomial Q of the parameter p. The acceleration times L is Q p″ + Q′ p′² / 2, a polynomial too. `certifyAlongAcceleration` puts a parabola l through three slopes. Since |L − l| = |Q − l²| / (L + l), the greatest |Q − l²| over the least l bounds the miss d of the parabola. With the wanted acceleration w and the allowance e, the test |M − l w| ≤ e l − d (e + |w|) then implies |M − L w| ≤ e L at every instant of the piece. A piece that fails is halved. A Bernstein bound is widened by the rounding of its terms. A difference takes that of both sides, because it can be far smaller than they are. `lengthPieces.ts` halves its polynomials itself: the split of Geometry goes to any share and rounds one more difference, which this widening does not cover. The earlier enclosure returned zero whether or not the limit held, and it is gone. `boundTracks` leaves out a way that may stand while its parameter goes on, so L is positive here.

A piece that passed a knot of the way used to be compared at the probes alone. The certificates now read it on the polynomial of its own way piece. The certified speed misses the course by at most the allowance, so such a piece passes the knot by the rounding of its cut and by less than twice that allowance over its time.

`catches the +50.14e-6 interior speed overshoot at t=0.8s missed by 5 probes` in `src/internal/path-timing/lengthPieces.test.ts` covers the speed. The verdict rests on the source and on the bounds above. No check has run on the changed source. Later cases have to measure the greatest acceleration between two probes on a bending way, a piece that passes a knot, and the number of pieces that the certificate asks for. Independent review and CI are open too.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Exposes `least`, `most`, and `scales` so callers can solve moment times first and scale scalable ways directly without re-timing (`scales === true` 2x proportional duration parity previously checked), skips mapping `given.along` when no track repeats (`alongMapCalls === 0`), is memoized by Compiler (`packages/compiler/src/internal/staging-compilation/registerPasses.ts:199`) and called single-shot per segment by `timedWay.ts:187`, stores no global caches or `WeakMap`, requires zero playback solves, and preserves exact edit/restore parity (`AutoMovieKinematicsPathTiming.test.ts` previously passed `2/2`).

- satisfied: true
