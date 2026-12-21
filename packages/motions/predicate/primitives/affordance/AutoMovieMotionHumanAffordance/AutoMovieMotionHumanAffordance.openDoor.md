# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The handle site drives both the aimed approach and the grip. The hand may lean or step to follow the moving handle without taking ownership of the door.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanAffordance.openDoor` builds only the `reach`/`held` phase list and one `gripOn` operand with `take: false` and `recourse: ["lean", "step"]`; reach distance, hand trajectory and leaf tracking are solved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The runtime cases in `packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.declarations.test.ts` cover a moving handle and both insertion outcomes.

AutoMovieMotionHumanAffordance.openDoor: Motion primitive. It returns the Motion compiler's prepared result for a hand taking a door handle and following the leaf; `src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human` computes the reach, grip and body recourse through the compiled `DOOR_HOLD` declaration. The public SDK test `packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.test.ts` ("openDoor holds the door handle from the reach") exercises `AutoMovieMotionHumanAffordance.openDoor` directly and asserts that openDoor holds the door handle from the reach.
