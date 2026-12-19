# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.transport

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPhasesTransport phase length { type: "transport", ...props }; the Motion compiler measures the travel and times the free movement at the performer's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.transport spreads the reach under the transport tag; it applies no Fitts law and reads no skill.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.transport times a movement in free space. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("transport declares a free movement the compiler times by Fitts's law to the free tolerance") compiles a 0.5 m reach as a phase length and asserts it lasts intercept + slope log2(0.5/FREE + 1) with the generic mechanisms at skill 0 and at skill 1, reporting exactly the intercept and slope keys, the elite faster than the novice.
