# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareGrip

## @evidence ../../../../../src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareGrip

Without a body this primitive declares an IAutoMovieMotionFrameTarget by grip side or explicit link. The body overload requests a bone reader from `src/internal/object-grips/prepareHumanGripFrame.ts#prepareHumanGripFrame`. Its `src/internal/object-grips/bindHumanGripFrame.ts#bindHumanGripFrame` binds the socket or worn grip and owns the world transform. This is the same motion compiler service used by `src/internal/action-preparation/prepareBaseHandsCourse.ts#prepareBaseHandsCourse` for an entered hand. The primitive never poses a bone.