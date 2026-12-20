# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.propCue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The named hand brings the held prop to a root-relative display pose and returns it to its entry pose.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStageFight.propCue binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStageFight.propCue: Composes an overlay custody move of the held prop to its display pose and back as entered; the compiler solves the arm and prop path. The feature case `weapon-prop-cue` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` cues a sword held in the right hand to a display pose raised before the right shoulder (0.6 s approach, 0.8 s hold, 0.6 s recover) and requires `accent` before `restore` and the right hand gripping the sword at both.
