# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.punch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the hand strike from the guard with trunk turn, rear-foot pivot, guarding glove and dropped-guard fault; the compiler solves the punch, contact and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playPunch, which writes literal delivered half phase from ranges, bend and surface tables, trunk turn from TURN and telegraph values from authored params, without calculating path or contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.punch: Composes the hand strike from the guard with trunk turn, rear-foot pivot, guarding glove and dropped-guard fault; the compiler solves the punch, contact and recovery. The feature case `strike-punch-straight` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws a straight at the sternum of a partner 0.9 m ahead and requires `launch`, `impact` and `recovered` in that order and the left, lead fist on the sternum at `impact`; the case `strike-punch-beyond-reach` requires the same straight at a partner 5 m to the side to be refused on `elbow`.
