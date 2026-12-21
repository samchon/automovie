# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.take

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The rear foot lands first. The entered lead selects the pair of authored sole targets and corresponding torso turn. The explicit neck tuck, knee depth and optional bounce share the stance interval.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGuard.take binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"take declares rear-then-lead footwork, neck tuck and trunk turn for explicit or entered lead"` in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts` calls `AutoMovieMotionHumanGuard.take` for `lead: "left"`, `"right"`, and `undefined`, asserting rear-then-lead step ordering, lift, neck tuck and trunk turn (or `sided` wrapping when lead is omitted) and admitting all three operation lists through `AutoMovieCompiler.motion.program`. Full playback of sole displacement, chin tuck and knee flexion is not exercised by this unit test.
