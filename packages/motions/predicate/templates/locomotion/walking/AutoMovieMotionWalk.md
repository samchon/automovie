# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, every off, passing and landing with the passing of the support and the balance before and after (`AutoMovieMotionWalk.ts:365-368`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`loads`, `shared`, `lifts`, `on`, and `arms` (`{ swings, out } | null`) are required authored inputs of `IWalk` (`AutoMovieMotionWalk.ts:116-184`, `internal/locomotion/walkHelpers.ts:147-215`); the builder supplies no default arm swing, sole roll, double-support share, load wait, or swing lift.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` inspects declarations only; staged walks play through the SDK without covering each option. Unproven through the SDK: order, continuity, `slope`, `waits`, `toes`, `passes`, `bobs`, `sinks`, `leans`, `arms`, `carries`. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.onMarks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and landing on a stated mark with the contacts that bear and the balance before and after (`AutoMovieMotionWalk.ts:521-551`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`shared`, `loads`, and each mark's `lift` are required authored inputs of `IMarks` and `IMark` (`AutoMovieMotionWalk.ts:212-238,248-262`); the builder chooses no default clearance or wait durations.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test calls it; `stepsTo.ts` plays it. Unproven: `ground`, `rests`, `waits`, `leans`, `lift`, `until`, order and continuity. The suite was not run in this review.

- satisfied: false

