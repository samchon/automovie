# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.propCue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an overlay custody move of the held prop to its display pose and back as entered; the compiler solves the arm and prop path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playPropCue, which writes literal approach, hold and recover phases plus a root-frame custodyMove path with authored poses, without computing placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.propCue: Composes an overlay custody move of the held prop to its display pose and back as entered; the compiler solves the arm and prop path. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStageFight.test.ts` ("propCue prepares the held cup display pose and restore") exercises `AutoMovieMotionHumanStageFight.propCue` directly and asserts that propCue prepares the held cup display pose and restore.
