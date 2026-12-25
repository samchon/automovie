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

