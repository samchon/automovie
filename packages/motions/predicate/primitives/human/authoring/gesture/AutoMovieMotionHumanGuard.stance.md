# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.stance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a side rule naming the stance foot; the compiler resolves which side the rule denotes for the entered performer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal stance side-rule object with the given foot unchanged, performing no lookup or body read.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanGuard.stance` keeps its promise: Returns a side rule naming the stance foot; the compiler resolves which side the rule denotes for the entered performer. No dedicated valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
