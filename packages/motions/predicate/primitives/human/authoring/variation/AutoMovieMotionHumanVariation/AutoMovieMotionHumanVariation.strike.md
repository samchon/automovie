# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the scattered frame target { type: "scattered", of, scatter: { type: "region", ...props } }; the Motion compiler's frame service draws where the strike lands when it places the target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.strike wraps the region's target and the draw's props; it draws no offset and reads no manner.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"strike and offset declare scattered frame targets and refuse frame resolution as service until variation scatter is bound"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions`, verifies `strike` emits a `scattered` `region` target, and confirms `AutoMovieCompiler.motion.frame` refuses resolution with a `service` finding.
