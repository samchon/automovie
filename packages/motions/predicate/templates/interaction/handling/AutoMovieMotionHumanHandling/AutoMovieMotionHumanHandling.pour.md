# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines a palm-held vessel's `reachArm` goals (upright above the receiver's mouth and pitched during flow) with a `custodyCarry` operand in a once-compiled human composition opened at `approachStart` through `retreatStart` and decisive at `flowStart`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function only builds literal frame targets (site mouth, proportional above with gap, tilt pitch), phase names from the caller's timing seconds and a cached compiler declaration via `AutoMovieMotionCompiler.human`; the Motion compiler solves the arm, vessel pose, contacts and timing. No pose, distance or clearance is calculated here.
