# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that stays kneeling as entered, returning a kneel part with an empty props record for the Motion compiler to hold the posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal kneel operation with an empty props object and calls no helper; the compiler evaluates the kneeling base.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.kneel declares: It declares a base that stays kneeling as entered, returning a kneel part with an empty props record for the Motion compiler to hold the posture. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
