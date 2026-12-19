# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.plan

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a literal legged movement declaration that plans footfalls and publishes stride cycles and touchdown cues; the compiler executes the gait table.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns type legged with the props spread unchanged, evaluating no footfall, stance or lead.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionLegged.plan: Returns a literal legged movement declaration that plans footfalls and publishes stride cycles and touchdown cues; the compiler executes the gait table. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("legged plan compiles the horse walk route") exercises `AutoMovieMotionLegged.plan` directly and asserts that legged plan compiles the horse walk route.
