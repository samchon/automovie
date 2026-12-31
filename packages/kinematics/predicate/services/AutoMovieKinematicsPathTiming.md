# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.integrate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Integrates a stated scalar speed curve (`rate`) with optional entry/exit ramps over `props.interval` into a directly playable scalar cubic curve (`IIntegrated`) with findings via `src/internal/path-timing/integrateRate.ts`. Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Emits a single cubic piece per knot interval whenever the analytic quartic remainder `|c3| h^4 / 64 <= tolerance` (exact for rate polynomials of degree at most 2, even when `tolerance === 0`), subdividing only intervals where `missed > tolerance`.
- Direct calculation: reviewed and applied. Integrates each cubic rate piece analytically into a quartic and computes the exact required subdivision count `Math.ceil(Math.sqrt(Math.sqrt(missed / tolerance)))` in closed form from the cubic Hermite remainder `|c3| h^4 / 64` (Burden and Faires, Theorem 3.9) without iterative bisection or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `integrate`.
- Decomposition: reviewed and applied. Splits the interval at ramp boundaries (`first`, `last`) and interior `rate.times` knots so each sub-interval integrates one smooth polynomial piece.
- Bounds: reviewed and applied. Uses the exact remainder bound `|c3| h^4 / 64` and guards clock resolution (`resolution = max(|from|, |to|) * Number.EPSILON`) and binary64 representability before subdividing, reporting the exact worst missed error when subdivision cannot meet `tolerance`.
- Simplification: reviewed and applied. `src/internal/path-timing/integrateRate.ts` collects sorted interior knots in a single pass with zero `Set`, zero `Array.filter`/`slice`, and exact two-pass `Float64Array` allocation (`times`, `coefficients`) writing cubics directly into `coefficients` with preallocated `sampleValues`/`sampleChanges` scratch buffers.
- Approximation: reviewed and applied. Exact for rate curves of degree <= 2; for cubic rates (quartic integrals), piecewise cubic Hermite approximation has exact certified error `<= tolerance`, falling back to endpoint-exact cubics plus an explicit `missing`/`missed` warning whenever `tolerance === 0` or binary64 clock resolution prevents finer knots.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless integrator reusing `@automovie/geometry`'s `writeCubicPiece` and `readStagedCurve` and preallocated local `Float64Array` buffers with no global caches or `WeakMap`, producing a directly playable cubic curve before playback requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.time

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

For damped timing, `timeStretch.ts` keeps the uniform grid whenever a limited track needs derivatives. Otherwise `dampedLaw.ts` can join adjacent grid steps in each half of the unforced range. For normalized time x the absolute fourth derivative is |1 − 4b + bx| exp(−x). Each half uses both ends and any interior stationary point 5 − 1/b. A stride must keep h at most 1/4 and M h⁴ / 384 within the residual allowance. Retained knots use the original turn calculation and reuse the endpoint exponentials from sizing. There is no second clock array.

The terminal cubic keeps its original knots. Alongside its interpolation error, replacing the remaining distance r and speed v at the end contributes at most r + 4hv/27 in normalized units. The value basis ranges from zero to one and the endpoint slope basis has magnitude at most 4/27. The interpolation allowance alone cannot bound this change. Shortening keeps the forward fallback and extending still appends a stationary piece. Local sizing and its consumers remain unverified.

Computes monotonic path-parameter timing (`progress`, `duration`, `least`, `most`, optional `scales`/`scalar`, and binding `tight` limit) over parameter `[0, 1]` subject to multi-track speed, acceleration, braking, and jerk limits, marks, rests, and corners via `src/internal/path-timing/timePath.ts`. Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Splits non-keyed paths at rests/corners, exits early with `value: null` when `duration === null` on an unconstrained way or `asked <= 0`, sets `scales: true` when longer durations time-scale the least timing without re-solving, skips rest-corner merging when `corners.length === 0`, and skips `Cubic.cubicRange` on smooth C1 interior knots.
- Direct calculation: reviewed and applied. Uses closed-form trapezoidal/S-curve timing on straight/single-limit stretches and direct duration scaling where `fixed` or `scales` applies before falling back to numerical search. Where a piece of a way keeps one line, `lineTurns` finds its reversals once from the curve and `wayLength` splits its sum there, so the polynomial speed on each side is summed exactly and the length table is not halved toward a kink.
- Solving: reviewed and applied. Solves constrained stretch timings (`timeStretch`) for remaining unknown durations and speed profiles under coupled speed/acceleration/braking/jerk bounds without running physical force simulation.
- Decomposition: reviewed and applied. Partitions non-keyed ways at interior `rests` and detected `corners` into independent zero-endpoint-speed stretches (`stretches`), solves each stretch separately, then allocates total duration across stretches via `shareDuration`/`shortenRuns`.
- Bounds: reviewed and applied. Uses `props.tolerance` to accept durations within `[least - tolerance, most + tolerance]`, detects corners using `given.angle` (default `LEAST_CORNER` = 0.001 rad), and distinguishes provably infeasible durations (`missed` when `asked < proven`) from unproved shorter durations (`undecided`). The root searches of `knotSeconds.ts`, `timingCells.ts`, `standsWithin.ts` and `placeAtLength.ts` under `src/internal/path-timing` take Newton steps up to their caps and then only halve, until a root meets its residual or width or no binary64 value lies inside its bracket. So a cap limits the Newton steps and never answers an open bracket.
- Simplification: reviewed and applied. `src/internal/path-timing/timePath.ts` skips mapping `given.along` completely when no track has `curve.repeats`, and `src/internal/path-timing/findCorners.ts` uses a monotonic `restCursor` (replacing `O(K * R)` `rests.some`) and defers `Cubic.cubicRange` until a non-rested interior knot has `maxJump !== 0`. Skipping minimum-time `least` computation when `duration !== null` was reviewed and rejected because `ITiming` requires `least`, `most`, `tight`, and infeasibility checks (`asked < least - tolerance`) before allocating shares across stretches.
- Approximation: reviewed and applied. `lengthPieces.ts` bounds numbers and ways of constant slope by Bernstein coefficients, and the speed and the acceleration on a bending way too. The jerk along a bending way is compared at the instants in `PROBES`, as the contract of `time` states. Every piece with a duration takes these certificates, and one without a duration is compared at its one instant. A limit that cannot be met gives an `undecided`, `missed` or `conflict` finding.

On a bending way the slope L is the square root of a polynomial Q of the parameter p. The acceleration times L is Q p″ + Q′ p′² / 2, a polynomial too. `certifyAlongAcceleration` puts a parabola l through three slopes. Since |L − l| = |Q − l²| / (L + l), the greatest |Q − l²| over the least l bounds the miss d of the parabola. A piece that fails is halved. A Bernstein bound is widened by the rounding of its terms. A difference takes that of both sides, because it can be far smaller than they are. The earlier enclosure returned zero whether or not the limit held, and it is gone. `boundTracks` leaves out a way that may stand while its parameter goes on, so L is positive here.

The certificates now read it on the polynomial of its own way piece. The certified speed misses the course by at most the allowance, so such a piece passes the knot by the rounding of its cut and by less than twice that allowance over its time.

The verdict rests on the source and on the bounds above.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Exposes `least`, `most`, and `scales` so callers can solve moment times first and scale scalable ways directly without re-timing, skips mapping `given.along` when no track repeats, is memoized by Compiler (`packages/compiler/src/internal/staging-compilation/registerPasses.ts:199`) and called single-shot per segment by `timedWay.ts:187`, stores no global caches or `WeakMap`, requires zero playback solves, and preserves exact edit/restore parity.

- satisfied: true
