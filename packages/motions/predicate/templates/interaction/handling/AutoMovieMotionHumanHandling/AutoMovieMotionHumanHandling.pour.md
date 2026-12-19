# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines a palm-held vessel's `reachArm` goals (upright above the receiver's mouth and pitched during flow) with a `custodyCarry` operand in a once-compiled human composition opened at `approachStart` through `retreatStart` and decisive at `flowStart`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function only builds literal frame targets (site mouth, proportional above with gap, tilt pitch), phase names from the caller's timing seconds and a cached compiler declaration via `AutoMovieMotionCompiler.human`; the Motion compiler solves the arm, vessel pose, contacts and timing. No pose, distance or clearance is calculated here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.pour: Motion template. It combines a palm-held vessel's `reachArm` goals (upright above the receiver's mouth and pitched during flow) with a `custodyCarry` operand in a once-compiled human composition opened at `approachStart` through `retreatStart` and decisive at `flowStart`. The feature case `handling-pour-into-cup` in `packages/motions/src/executable/cases/feature/pourFeatures.ts` stages a stock pitcher held by its `handle` in the right hand of an average performer and a stock cup at (-0.1, 0.9, 0.35). It plays `pour` from the pitcher into the cup with a 70° tilt and a 0.06 m gap, over phases of 0.8, 0.5, 0.8, 0.5 and 0.8 s, transferring 150 of 500 ml. It requires `flowStart` before `flowEnd`; the pitcher's `lip` to meet the cup's `mouth` within the gap plus 0.01 m at both events; the lip to end within 0.01 m of where it started; and the right hand to grip the pitcher throughout the film.
