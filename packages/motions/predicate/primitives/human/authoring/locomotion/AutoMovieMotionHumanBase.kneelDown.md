# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneelDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering onto one or both knees and optional rise as a support part with foot, toe, knee and hand contacts, self contacts and posture keys for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The caller supplies the lead knee, posture, contact cues and the end of any hand rest on a thigh. The compiler locates each support.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` exercises `AutoMovieMotionHumanBase.kneelDown` via `prepareKneelTransition` and admits it through `AutoMovieCompiler.motion.program`. Played kneeling transitions are exercised in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts`.
