# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.propCue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an overlay custody move of the held prop to its display pose and back as entered; the compiler solves the arm and prop path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playPropCue, which writes literal approach, hold and recover phases plus a root-frame custodyMove path with authored poses, without computing placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStageFight.propCue` keeps its promise: Composes an overlay custody move of the held prop to its display pose and back as entered; the compiler solves the arm and prop path. The namespace SDK cases in `packages/motions/src/executable/cases/feature/stageFightFeatures.ts` (stageFightFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
