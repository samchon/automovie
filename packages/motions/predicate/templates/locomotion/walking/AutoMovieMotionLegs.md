# src/templates/locomotion/walking/AutoMovieMotionLegs.ts#AutoMovieMotionLegs.go

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the way of the trunk and the steps of every foot by the authored order, duty, stride and period, with the contacts that stay until the first swing (`AutoMovieMotionLegs.ts:66-103`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Footholds and leaving shares are arithmetic on the authored order, duty, stride and passes as the gait is defined; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test exists; only the legged staged cases play it. Unproven: `sinks`, `near`, `lift`, other `duty` values, the step order and continuity. Add `AutoMovieMotionLegs.test.ts`. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionLegs.ts#AutoMovieMotionLegs.passed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a number of passes and declares nothing (`AutoMovieMotionLegs.ts:106-108`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It adds the largest authored phase to the authored number of passes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls it. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionLegs.ts#AutoMovieMotionLegs.foothold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It builds one frame reference and combines no primitives into an action (`AutoMovieMotionLegs.ts:111-113`). Move it to an internal helper.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It shifts the held foot frame by the authored amounts.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls it directly. The suite was not run in this review.

- satisfied: false
