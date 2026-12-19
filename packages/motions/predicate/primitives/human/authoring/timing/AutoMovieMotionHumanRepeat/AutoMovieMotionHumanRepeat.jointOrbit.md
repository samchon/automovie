# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.jointOrbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanRepeatOrbit declaration { type: "orbit", ...props } carrying the caller's bone names and signed clinical shares; the Motion compiler repeats the orbit.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.jointOrbit constructs only the literal orbit stroke declaration from props and calls no helper or angle calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.jointOrbit returns an orbit stroke declaration carrying the nominated bones and signed flexion and abduction shares. The public SDK test 'declares a joint orbit and repeats it as clinical joint motion when compiled' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts prepares the orbit with two decisive events, compiles it into readable clinical joint motion that moves the head at the first quarter cycle, and verifies the head returns to its start angles at the end.
