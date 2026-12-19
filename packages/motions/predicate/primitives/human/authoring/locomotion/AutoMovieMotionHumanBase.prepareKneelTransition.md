# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareKneelTransition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a kneel transition with a rise on one clock by pairing the kneelDown support declaration with phases reaching knee contact, settled and optional knee-off cues for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its helpers prepareKneelingClock and kneelDown only build literal phase sequences and contact declarations, the clock scaling KNEEL_PHASE_SECONDS from cited reference data and the operation taking authored props; no duration or posture is solved here, and the compiler computes the transition. The knee is required; the everyday kneel passes the performer's dominant foot through AutoMovieMotionHumanDominance.foot when the author names none.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.prepareKneelTransition declares: It returns a kneel transition with a rise on one clock by pairing the kneelDown support declaration with phases reaching knee contact, settled and optional knee-off cues for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("prepareKneelTransition schedules one-knee and both-knee transitions") exercises AutoMovieMotionHumanBase.prepareKneelTransition through AutoMovieMotionCompiler.human: a one-knee transition with its returned clock compiles to standing with a settled event, while a both-knee held transition is expected to compile to kneeling with a settled event; the compiler currently refuses that case at contacts[1].target, where no fitted posture retains the contacts at 1.684 s, and at contacts[2].target with a 35.0 mm miss at 2.130 s.
