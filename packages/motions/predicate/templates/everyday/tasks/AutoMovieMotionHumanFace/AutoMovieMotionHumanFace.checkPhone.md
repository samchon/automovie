# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone

## @evidence ../../../../../src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone

Motion template for reading a phone. Paths are under `packages/motions/src/`. The method sets the `screen` point and the kind `read` and calls `handToFace`, which runs `internal/face-gestures/playFaceTask.ts#playFaceTask`. The read row of `internal/face-gestures/hand-to-face-rows/ROWS.ts#ROWS` carries the sourced head flexion of `internal/face-gestures/hand-to-face-sheet/HEAD.ts#HEAD`, and `internal/face-gestures/locateFaceTask.ts#locateFaceTask` states the viewing frame from `internal/face-gestures/SHEET_SIGHT.ts#SHEET_SIGHT`. The pose is computed in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.

For reading below eye level, the template declares both still and walking goals, including the travel clock for each. `internal/motion-compiler/prepareCarrierBinding.ts#prepareCarrierBinding` selects the binding from the carrier name before preparing the occurrence.
