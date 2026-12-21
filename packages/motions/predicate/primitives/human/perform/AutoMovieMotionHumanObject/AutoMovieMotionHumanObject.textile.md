# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.textile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The grid and solver belong to the placement. The compiler derives the material from its model.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanObject.textile` attaches `soft: { type: "textile", ...props }` to `prop(placement)` without constructing cloth grids, reading thickness or solving drape dynamics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.test.ts requests all fifteen towel particles at entry. The case has not been run on the new SDK.
