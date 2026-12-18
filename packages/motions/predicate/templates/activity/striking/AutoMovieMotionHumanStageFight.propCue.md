# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.propCue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an overlay custody move of the held prop to its display pose and back as entered; the compiler solves the arm and prop path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playPropCue, which writes literal approach, hold and recover phases plus a root-frame custodyMove path with authored poses, without computing placement.
