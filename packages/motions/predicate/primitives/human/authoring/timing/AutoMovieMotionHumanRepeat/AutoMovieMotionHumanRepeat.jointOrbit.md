# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.jointOrbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanRepeatOrbit declaration { type: "orbit", ...props } carrying the caller's bone names and signed clinical shares; the Motion compiler repeats the orbit.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.jointOrbit constructs only the literal orbit stroke declaration from props and calls no helper or angle calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.jointOrbit returns an orbit stroke declaration carrying the nominated bones and signed flexion and abduction shares. The public SDK test 'declares a joint orbit and repeats it as clinical joint motion when compiled' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts checks the orbit declaration and its compilation as clinical joint motion, and the repeat preparation currently returns the finding 'effector: a orbit stroke needs the point that strokes' for that orbit stroke.
