# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

## @evidence ../../../../../../src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

This Motion primitive declares a prop leaving a launcher along the line between two of its own points, at a stated speed. It returns an `IAutoMovieMotionHumanPartCustodyLoose`, the operand `custodyLoose` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` answers through `packages/motions/src/internal/custody/custodyLoose.ts#custodyLoose`, which refuses a negative speed or a point the prop does not declare. It adds the releasing hand's sampled velocity to the speed along that line, starting from the prop's frame at the release.

`src/internal/custody/custodyLoose.ts#custodyLoose` treats the earlier `from` and `to` fields as an `own` line. The declaration also admits a mouth line or an omitted side. The current compiler refuses both because its velocity calculation requires a named hand and two points on the prop.
