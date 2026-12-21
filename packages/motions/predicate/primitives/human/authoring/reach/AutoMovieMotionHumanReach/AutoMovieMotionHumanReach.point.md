# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.point

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a pointing index finger aligned with a target out of contact and its relaxation; the Motion compiler aims the finger and follows a moving target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns only the `reachPoint` operation record containing the caller's props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` imports `AutoMovieMotionHumanReach` from `@automovie/motions`, builds a `reachPoint` operation targeting `(-0.8, 1.6, 2.5)` with `times: { point: "hold", relax: "back" }`, asserts `pointed.type === "reachPoint"`, and admits it through `AutoMovieCompiler.motion.program`. Played index-phalanx alignment and return to entry are exercised in feature cases (`packages/motions/src/executable/cases/feature/reachFeatures.ts`) rather than this unit test.
