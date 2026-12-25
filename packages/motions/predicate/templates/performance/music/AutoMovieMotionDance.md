# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.steps

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and footfall by name with the passing of the support, the contacts of every part and the closing stand (`AutoMovieMotionDance.ts:110-151`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lift` and `air` are required authored inputs of `ISteps` (`AutoMovieMotionDance.ts:95,103,110`); step timings, swing clearance, and closing stands follow directly from the authored inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionDance.test.ts:40-45` observes `air` only. Unproven through the SDK: `by: "scene"`, `rises`, `hips`, `ball`, `closes: null`, `lift`, the order and continuity of the steps. The suite was not run in this review.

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

