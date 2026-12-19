# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the Motion compiler's prepared result for a hand taking a door handle and following the leaf; `src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human` computes the reach, grip and body recourse through the compiled `DOOR_HOLD` declaration.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/affordance/prepareHumanDoorOpening.ts#prepareHumanDoorOpening`, which only constructs the reach/held phases and a `gripOn` operand and binds them to the compiled `DOOR_HOLD` declaration from `src/internal/affordance/DOOR_HOLD.ts#DOOR_HOLD`. The helper performs no solve or contact check; preparation belongs to the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanAffordance.openDoor` keeps its promise: Motion primitive. It returns the Motion compiler's prepared result for a hand taking a door handle and following the leaf; `src/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human` computes the reach, grip and body recourse through the compiled `DOOR_HOLD` declaration. The door-operating SDK case `affordance-door` in `packages/motions/src/executable/cases/feature/affordanceFeatures.ts` exercises the hinge door stroke through `Affordance.operate` and the shared motion bounds of joint limits, clearance, continuity and determinism; the held-handle `openDoor` entry has no dedicated SDK case yet.
