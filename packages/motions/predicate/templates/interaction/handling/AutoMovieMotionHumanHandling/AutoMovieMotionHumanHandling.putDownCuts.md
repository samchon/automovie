# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownCuts

## @evidence .agents/skills/contracts/templates.mdWalking and standing cuts open after release.

## @evidence .agents/skills/contracts/templates.mdAutoMovieMotionHumanHandling.putDownCuts binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.mdWalking and standing cuts open after release. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling putDownCuts returns a fresh put-down cut table") calls `putDownCuts` twice. It requires the two results to be distinct objects with the same entries, and the table to have at least one entry, so an author's change to one copy cannot reach the action's own cuts.
