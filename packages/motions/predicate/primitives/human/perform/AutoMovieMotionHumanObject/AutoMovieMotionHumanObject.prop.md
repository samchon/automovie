# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prop

## @evidence ../../../../../src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prop

The staging primitive forwards subject, model, placement and optional movement to `src/internal/motion-compiler/prepareStagedProp.ts#prepareStagedProp`. This motion compiler service binds the starting transform, rotates each site normal from its local up axis and reads the available shapes and body. The public call returns the resulting IAutoMovieMotionHumanProp unchanged.