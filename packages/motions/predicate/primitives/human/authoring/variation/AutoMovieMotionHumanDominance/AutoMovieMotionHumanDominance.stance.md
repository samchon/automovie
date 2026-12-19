# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.stance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the authored fighting stance or derives orthodox for a right-hand dominant performer and southpaw otherwise from AutoMovieMotionHumanDominance.of(context).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.stance selects the literal stance label from the authored value or the dominant hand through of(context); it computes no guard or foot placement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanDominance.stance declares orthodox or southpaw from the performer's dominant hand. The public SDK tests in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.test.ts check the default and left-hander stances through the public SDK.
