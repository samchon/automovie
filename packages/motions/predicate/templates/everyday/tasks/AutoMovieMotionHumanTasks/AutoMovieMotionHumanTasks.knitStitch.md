# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.knitStitch

## @evidence ../../../../../src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.knitStitch

Motion template for one knit stitch against a resting needle. Paths are under `packages/motions/src/`. The method forwards to `internal/textile-actions/drawLoop.ts#drawLoop`, which declares a `traceAlong` of the working needle in the resting needle's frame with `primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool`, both kept grips with `internal/prop-custody/carryHeld.ts#carryHeld`, the caller's digit keys with `AutoMovieMotionHumanHand.sequence` when there are any, and runs `internal/layered-action/performLayered.ts#performLayered` with phases of the caller's seconds. The path, arm and digits are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
