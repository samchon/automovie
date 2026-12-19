# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the stride, plant and release phases with opposite-foot lunge, launch swing through release wrist to follow and opening hand; the compiler solves the stride, throw and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase seconds and a speed aim to the authored target, uses releaseWrist with cited overarm wrist data and armLengths follow, and delegates to performLayered without computing the stride or throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanThrowing.strideThrow` keeps its promise: Composes the stride, plant and release phases with opposite-foot lunge, launch swing through release wrist to follow and opening hand; the compiler solves the stride, throw and ball flight. The namespace SDK cases in `packages/motions/src/executable/cases/feature/throwFeatures.ts` (throw-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
