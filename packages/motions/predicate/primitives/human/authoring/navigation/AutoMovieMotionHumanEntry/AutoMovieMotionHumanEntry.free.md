# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free

## @evidence ../../../../../../src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free

Motion primitive. It declares hands that must be empty and unloaded as a requirement with `free`. It calls nothing. The compiler's `packages/motions/src/internal/action-entry/admitHumanEntryRequirement.ts#admitHumanEntryRequirement` checks each listed hand and refuses an occupied one.
