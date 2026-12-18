# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along

## @evidence ../../../../../../src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along

Motion primitive. `along` puts the effector, path, frame, contact, pace or times, elbow rule and instants into a `traceAlong` operation. When a context is given it returns what `packages/motions/src/internal/motion-compiler/path/prepareTraceAlong.ts#prepareTraceAlong` returns for the same props. The motion compiler dispatches `traceAlong` operations to that very function, so hand or tool placement, path timing, contact windows and refusals are its work; nothing is added here.
