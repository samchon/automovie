# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareKneelTransition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a kneel transition with a rise on one clock by pairing the kneelDown support declaration with phases reaching knee contact, settled and optional knee-off cues for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its helpers prepareKneelingClock and kneelDown only build literal phase sequences and contact declarations, the clock scaling KNEEL_PHASE_SECONDS from cited reference data and the operation taking authored props; no duration or posture is solved here, and the compiler computes the transition.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.prepareKneelTransition declares: It returns a kneel transition with a rise on one clock by pairing the kneelDown support declaration with phases reaching knee contact, settled and optional knee-off cues for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
