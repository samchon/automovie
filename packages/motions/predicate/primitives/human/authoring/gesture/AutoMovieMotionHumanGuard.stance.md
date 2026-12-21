# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.stance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a side rule naming the stance foot; the compiler resolves which side the rule denotes for the entered performer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal stance side-rule object with the given foot unchanged, performing no lookup or body read.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"stance, opponent and delivery build symbolic rules, virtual targets and combination timing"` in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts` asserts `AutoMovieMotionHumanGuard.stance("lead")` and `AutoMovieMotionHumanGuard.stance("rear")` return `{ type: "stance", foot }` and binds `stance("lead")` inside `delivery(...)` admitted through `AutoMovieCompiler.motion.program`. Resolving the stance side against a played orthodox or southpaw stance is not exercised by this unit test.
