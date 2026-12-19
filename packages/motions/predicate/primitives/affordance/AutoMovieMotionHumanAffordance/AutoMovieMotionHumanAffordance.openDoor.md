# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the Motion compiler's prepared result for a hand taking a door handle and following the leaf; `src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human` computes the reach, grip and body recourse through the compiled `DOOR_HOLD` declaration.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/affordance/prepareHumanDoorOpening.ts#prepareHumanDoorOpening`, which only constructs the reach/held phases and a `gripOn` operand and binds them to the compiled `DOOR_HOLD` declaration from `src/internal/affordance/DOOR_HOLD.ts#DOOR_HOLD`. The helper performs no solve or contact check; preparation belongs to the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanAffordance.openDoor: Motion primitive. It returns the Motion compiler's prepared result for a hand taking a door handle and following the leaf; `src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human` computes the reach, grip and body recourse through the compiled `DOOR_HOLD` declaration. The public SDK test `packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.test.ts` ("openDoor holds the door handle from the reach") exercises `AutoMovieMotionHumanAffordance.openDoor` directly and asserts that openDoor holds the door handle from the reach.
