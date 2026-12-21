# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.idle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declare the supplied habit rates and transitions on a seeded window.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.idle` returns `{ type: 'recurring', ...props }` directly without sampling random intervals, scheduling habit occurrences or blending clips locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine act idle compiles recurring habits over its window` in `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.idle` with a seeded 4 s window and one `rest` habit, asserting `type === 'recurring'`, one act entry and `end > start`.
