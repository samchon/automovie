# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The handle site drives both the aimed approach and the grip. The hand may lean or step to follow the moving handle without taking ownership of the door.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanAffordance.openDoor` builds only the `reach`/`held` phase list and one `gripOn` operand with `take: false` and `recourse: ["lean", "step"]`; reach distance, hand trajectory and leaf tracking are solved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two public SDK unit tests exercise `AutoMovieMotionHumanAffordance.openDoor`:

- `"openDoor declares a handle grip on the door and admits the program through the compiler"` in `packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.test.ts` compiles the declared door-handle grip program through `AutoMovieCompiler.motion.program`.
- `"the same moving door site controls the reach and grip"` in `packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.declarations.test.ts` verifies the reach phase and `gripOn` operand bind the same moving door handle site with `take: false`.
