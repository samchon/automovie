# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.time

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The curves, pace, marks, rests, rig limits and tolerance determine the timing. Limits on the same scalar use one signed distance law when its slope keeps one sign and stays away from zero. The test for a shared curve compares knots and coefficients independently of the body or joint names.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A passed limit counts as kept while 1e-4 more time would keep it (DURATION_CLOSENESS), lengths are missed by up to 5e-5 of a limit (LENGTH_CLOSENESS) and limits are taken lower by 2e-4 (softTracks.ts ROOM). These check tolerances are fixed shares, not derived from the declared tolerance. Repair: derive them from it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsPathTiming.test.ts` varies scales a thousandfold, speeds, rests and curve shapes. It checks the finding when a path has neither a limit nor a duration. `boundApproaches.test.ts` follows the timed coordinate through playback in both directions, checks speed and acceleration across each ramp and doubles the allotted time.

- satisfied: true

# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.integrate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The authored rate, ramps and interval, the incoming value and speed, and the coordinate allowance determine the integral. The service reads no rig names, positions or axes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The cubic Hermite approximation and exact quartic remainder bound `|c₃| h⁴ / 64` in `src/internal/path-timing/integrateRate.ts` cite Burden and Faires (2011), Ch. 3.4, Theorem 3.9. The error is in the coordinate's units. Dividing the interval into equal parts reduces that error by the fourth power of their count. Binary64 relative spacing bounds the precision of the remainder and of the knot times in seconds. Exactly representable steps at both ends also qualify.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

Integration visits each rate span once, before playback, using the public Geometry cubic operations and request-local arrays. Exact integrals need a single cubic per span even at zero allowance. A shortened ramp is reported first. A quartic without an allowance or without representable subdivisions retains its endpoint values and speeds and reports the largest remaining error. The final pass of `layRates` locates those warnings at the authored statement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/services/AutoMovieKinematicsPathTiming.test.ts` checks constant, quadratic, signed and cubic rates, incoming speed and the error on both sides of the representable clock spacing. It scales time by 0.1 and 100 and values by 0.001 and 1000. `packages/compiler/src/internal/staging-compilation/rateChannels.test.ts` plays an unbounded channel through the compiler with absent, subnormal and ordinary tolerances. It checks endpoints, rates, source paths and the order of the ramp and interpolation warnings.

- satisfied: true
