# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUpCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walking cut keeps the grip after the lift. A cut before closure remains empty-handed.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHandling.pickUpCuts binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walking cut keeps the grip after the lift. A cut before closure remains empty-handed. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling pickUpCuts returns a fresh pickup cut table") calls `pickUpCuts` twice. It requires the two results to be distinct objects with the same entries, and the table to have at least one entry, so an author's change to one copy cannot reach the action's own cuts.
