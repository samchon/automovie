# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind the requested glove or both gloves to live targets. The elbow follows its own pole when supplied. The other arm remains available when only one hand guards.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGuard.hold binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"hold declares both-hand or single-hand live fist goals for explicit or entered lead"` in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts` exercises `AutoMovieMotionHumanGuard.hold` for explicit `left`/`right` leads, `lead`/`rear`/sided hand selectors, and an omitted lead, asserting the returned operation type (`reachBoth`, `reachArm`, or `sided`) and admitting each declaration through `AutoMovieCompiler.motion.program`. Full playback placement of the gloves and guard-style separation are not exercised by this unit test.
