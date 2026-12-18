# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence ../../../../../src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

Motion primitive for a powered descent onto a pad at an authored second. It returns an `IAutoMovieMotionMovementEntity` with two states, the burn's entry state and the pad at touchdown, under a uniform gravity pull and the authored thrust and tilt limits. The authored `sink` is written as a downward velocity component.

The touchdown velocity takes its downward component from `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure`. The burn's path and thrust attitude between those two states are solved by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, which `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement` calls.
