# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence ../../../../../src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

Motion template for a press whose cap fails. The finish calculation in `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure` combines the base delay with the optional hold. Paths are under `packages/motions/src/`. It declares a press and a `misfire` phase with the dipped and aimed poses of `internal/rifle-drill/RIFLE_DRILL_POSES.ts#RIFLE_DRILL_POSES` and no recoil, and runs `internal/layered-action/performLayered.ts#performLayered`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
