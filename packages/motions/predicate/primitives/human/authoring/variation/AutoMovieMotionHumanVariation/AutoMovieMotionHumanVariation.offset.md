# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.offset

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the scattered frame target { type: "scattered", of, scatter: { type: "deviation", ...props } }; the Motion compiler's frame service draws the miss when it places the target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.offset wraps the aimed target and the deviation's props; it draws no offset and checks no bound.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"strike and offset declare scattered frame targets and refuse frame resolution as service until variation scatter is bound"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions`, verifies `offset` emits a `scattered` `deviation` target, and confirms `AutoMovieCompiler.motion.frame` refuses resolution with a `service` finding.
