# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the stride, plant and release phases with opposite-foot lunge, launch swing through release wrist to follow and opening hand; the compiler solves the stride, throw and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase seconds and a speed aim to the authored target, uses releaseWrist with cited overarm wrist data and armLengths follow, and delegates to performLayered without computing the stride or throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.strideThrow: Composes the stride, plant and release phases with opposite-foot lunge, launch swing through release wrist to follow and opening hand; the compiler solves the stride, throw and ball flight. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("throwing strideThrow prepares the overarm delivery with its stride") exercises `AutoMovieMotionHumanThrowing.strideThrow` directly and asserts that throwing strideThrow prepares the overarm delivery with its stride.
