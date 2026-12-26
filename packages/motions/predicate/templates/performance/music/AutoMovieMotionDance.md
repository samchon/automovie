# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.steps

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and footfall by name with the passing of the support, the contacts of every part and the closing stand (`AutoMovieMotionDance.ts:110-151`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lift` and `air` are required authored inputs of `ISteps` (`AutoMovieMotionDance.ts:95,103,110`); step timings, swing clearance, and closing stands follow directly from the authored inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionDance.test.ts` observes `air` timing and plays `steps` through the SDK with `by: "scene"`, `rises`, `hips`, `ball: true`, `closes: null`, `lift`, beat order, and join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.sway

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the feet that bear, the entry, the repeated hip cycle and the closing on the authored beats (`AutoMovieMotionDance.ts:180-267`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycle positions are data of the action scaled by the authored `aside` and `sinks`; counts and period are arithmetic on the authored ones.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionDance.test.ts` checks the declared cycle and plays `sway` through the SDK, asserting `aside`, `sinks`, `free`, `opens`, zero missed statements, and continuity across entry, cycle, and tail joins. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

