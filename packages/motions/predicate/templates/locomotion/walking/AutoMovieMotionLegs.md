# src/templates/locomotion/walking/AutoMovieMotionLegs.ts#AutoMovieMotionLegs.go

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the way of the trunk and the steps of every foot by the authored order, duty, stride and period, with the contacts that stay until the first swing (`AutoMovieMotionLegs.ts:66-103`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Footholds and leaving shares are arithmetic on the authored order, duty, stride and passes as the gait is defined; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionLegs.test.ts` plays `go` through the SDK on a 4-legged walker covering `sinks`, `near`, `lift`, multiple `duty` values (`0.55` and `0.75`), foot phase order, and pass-join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

