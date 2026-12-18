# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareKneelTransition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a kneel transition with a rise on one clock by pairing the kneelDown support declaration with phases reaching knee contact, settled and optional knee-off cues for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its helpers prepareKneelingClock and kneelDown only build literal phase sequences and contact declarations, the clock scaling KNEEL_PHASE_SECONDS from cited reference data and the operation taking authored props; no duration or posture is solved here, and the compiler computes the transition.
