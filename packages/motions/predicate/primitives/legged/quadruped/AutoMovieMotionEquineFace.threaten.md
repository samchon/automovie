# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.threaten

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Pin the ears and turn the neck and head.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineFace.threaten` passes `directions: props.pinned` and `turns: props.turns` into `hold` (`AutoMovieMotionLegged.keyed`) without evaluating neck limits or ear orientation locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` (`FACE_ACTS` entry `threaten`) compiles `AutoMovieMotionEquineFace.threaten` with pinned ears and neck/head turns as a `leggedAct` plan on `HORSE` with positive duration.
