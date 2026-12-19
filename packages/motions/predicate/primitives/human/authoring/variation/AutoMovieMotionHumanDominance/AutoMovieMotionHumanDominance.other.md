# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.other

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the contralateral side label for the supplied handedness, left for right and right for left; the Motion compiler performs any mirrored motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.other is a two-branch label switch with no helper call, body access or computed value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDominance.other returns the contralateral side for a supplied handedness. The public SDK test 'returns the contralateral side and restores the original when applied twice' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.test.ts verifies that right becomes left, left becomes right, and applying the function twice restores the original side.
