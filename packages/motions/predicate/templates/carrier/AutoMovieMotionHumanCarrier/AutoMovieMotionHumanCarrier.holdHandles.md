# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence ../../../../src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

Motion template that keeps both hands on a carrier's handles through a hold. The held duration is the caller's duration less both transitions. Paths are under `packages/motions/src/`. It declares reach, held and let-go phases from the caller's duration and transition, two grips from `internal/carrier/handleGrip.ts#handleGrip`, and runs `internal/carrier/CARRIED_HANDS.ts#CARRIED_HANDS`, an overlay over the entered walk. The reaches and grips on the moving handles are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
