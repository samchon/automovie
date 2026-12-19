# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.plan

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a literal legged movement declaration that plans footfalls and publishes stride cycles and touchdown cues; the compiler executes the gait table.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns type legged with the props spread unchanged, evaluating no footfall, stance or lead.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionLegged.plan` keeps its promise: Returns a literal legged movement declaration that plans footfalls and publishes stride cycles and touchdown cues; the compiler executes the gait table. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
