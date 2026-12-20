# src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held tool keeps its optional working pose through the full squeeze, dwell and return. The selected digit follows the driven site from squeeze to end.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHeldTool.workHeld binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHeldTool.workHeld: Motion template. It composes a held tool's squeeze, hold and release of one joint, with an optional approach move to an authored working pose and a `handDriveHeld` operand over the squeeze/actuated/release/end instants, decisive at `actuated`. The feature case `handling-work-held-lever` in `packages/motions/src/executable/cases/feature/workHeldFeatures.ts` stages a stock fire extinguisher on the floor at (-0.25, 0, 0.35). An average performer picks it up by its `handle` with the right hand and a 0.1 m lift. The performer then squeezes its `leverTip` with the thumb over 0.3 s, dwells 0.5 s and releases over 0.3 s. The case requires the `leverTip` to move by more than the site tolerance from `squeeze` to `actuated`, and to be back within it at the film's end.
