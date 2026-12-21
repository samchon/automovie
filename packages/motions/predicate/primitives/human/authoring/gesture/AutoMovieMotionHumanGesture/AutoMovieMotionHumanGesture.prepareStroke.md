# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A paired reach places the left palm at the authored site and the right against it. A fist pump mirrors lateral placement and inward-palm fist orientation by side. A complete authored stroke can supply other operations.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGesture.prepareStroke binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Five tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.test.ts` exercise `AutoMovieMotionHumanGesture.prepareStroke`:

- `"palmsTogether declares a four-phase clock and paired palm contact meeting at the authored site"` verifies the four-phase clock (`prepare`, `strokeStart`, `strokeEnd`, `retract`), paired `reachBoth` targets meeting at the authored site, and program admission via `AutoMovieCompiler.motion.program`.
- `"returns an already authored stroke verbatim"` verifies an already authored stroke object is returned unchanged.
- `"palmsTogether forwards explicit approach seconds and transport pace without defaults"` verifies explicit `approach` transport pace and `retract` duration are forwarded untouched.
- `"fistPump mirrors authored lateral placement and neutral fist facing on left and right sides across bodies"` compiles and plays left and right `fistPump` strokes with authored proportional `pump` placement through `AutoMovieCompiler.motion.prepare` on both `m-average` and `f-small` bodies, verifying mirrored lateral hand X sign and downward pump travel without consumer facing vectors.
- `"fistPump plays default chest-height placement on left and right sides"` compiles and plays default-placement `fistPump` strokes through `AutoMovieCompiler.motion.prepare` on both sides and verifies mirrored lateral X sign and downward stroke excursion.

Full playback of palms-together contact and other gesture kinds is also exercised through feature cases in `packages/motions/src/executable/cases/feature/gestureFeatures.ts`.
