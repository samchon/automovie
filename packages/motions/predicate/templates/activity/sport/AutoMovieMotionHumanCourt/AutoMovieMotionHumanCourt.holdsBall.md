# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.holdsBall

## @evidence ../../../../../src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.holdsBall

Query of the entry state. It returns a `boolean`: whether the named ball is among the values of `context.entry.holds`.

It passes the entry holds and ball id to `internal/motion-compiler/composition/holdsEntryProp.ts#holdsEntryProp` under `packages/motions/src/`. The same service answers the `holdsProp` operand for a specified hand in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`. The court query accepts either hand.
