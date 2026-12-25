# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.steps

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and footfall by name with the passing of the support, the contacts of every part and the closing stand (`AutoMovieMotionDance.ts:110-151`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

An absent `lift` becomes 0.03 legs and an absent `air` 0.25 s (`AutoMovieMotionDance.ts:110`, `300`), a clearance and a physical duration chosen by the builder. Require them as authored values.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionDance.test.ts:40-45` observes `air` only. Unproven through the SDK: `by: "scene"`, `rises`, `hips`, `ball`, `closes: null`, `lift`, the order and continuity of the steps. The suite was not run in this review.

- satisfied: false

# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.footAfter

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a place as numbers and declares nothing (`AutoMovieMotionDance.ts:154-156`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It reads the last authored footfall of one side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls it. The suite was not run in this review.

- satisfied: false

# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.sway

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the feet that bear, the entry, the repeated hip cycle and the closing on the authored beats (`AutoMovieMotionDance.ts:180-267`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycle positions are data of the action scaled by the authored `aside` and `sinks`; counts and period are arithmetic on the authored ones.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionDance.test.ts:47-69` checks the declared cycle and that it plays without a missed statement. Unproven: the observable effect of `aside`, `sinks`, `free`, `opens` and continuity at the joins of entry, cycle and tail. The suite was not run in this review.

- satisfied: false

# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.roundOf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a turned place as numbers, not a declaration (`AutoMovieMotionDance.ts:270-272`). Remove the public wrapper.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It rotates an authored place by the authored degrees.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls it. The suite was not run in this review.

- satisfied: false
