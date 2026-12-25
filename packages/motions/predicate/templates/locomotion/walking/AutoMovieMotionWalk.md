# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, every off, passing and landing with the passing of the support and the balance before and after (`AutoMovieMotionWalk.ts:365-368`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`loads`, `shared`, `lifts`, `on`, and `arms` (`{ swings, out } | null`) are required authored inputs of `IWalk` (`AutoMovieMotionWalk.ts:116-184`, `internal/locomotion/walkHelpers.ts:147-215`); the builder supplies no default arm swing, sole roll, double-support share, load wait, or swing lift.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` checks structural declarations and plays `walk` through the SDK covering step order, join continuity, `slope`, `waits`, `toes`, `passes`, `bobs`, `sinks`, `leans`, `arms`, and `carries`. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.onMarks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and landing on a stated mark with the contacts that bear and the balance before and after (`AutoMovieMotionWalk.ts:521-551`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`shared`, `loads`, and each mark's `lift` are required authored inputs of `IMarks` and `IMark` (`AutoMovieMotionWalk.ts:212-238,248-262`); the builder chooses no default clearance or wait durations.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` plays `onMarks` through the SDK covering `ground`, `rests`, `waits`, `leans`, `lift`, `until`, beat order, and join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

