# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A paired reach places the left palm at the authored site and the right against it. A complete authored stroke can supply other operations.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGesture.prepareStroke binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.test.ts` exercise `AutoMovieMotionHumanGesture.prepareStroke`:

- `"palmsTogether declares a four-phase clock and paired palm contact meeting at the authored site"` verifies the four-phase clock (`prepare`, `strokeStart`, `strokeEnd`, `retract`), paired `reachBoth` targets meeting at the authored site, and program admission via `AutoMovieCompiler.motion.program`.
- `"returns an already authored stroke verbatim"` verifies an already authored stroke object is returned unchanged.
- `"palmsTogether forwards explicit approach seconds and transport pace without defaults"` verifies explicit `approach` transport pace and `retract` duration are forwarded untouched.

Full playback of palms-together contact and other gesture kinds is exercised through feature cases in `packages/motions/src/executable/cases/feature/gestureFeatures.ts` rather than this unit test.
