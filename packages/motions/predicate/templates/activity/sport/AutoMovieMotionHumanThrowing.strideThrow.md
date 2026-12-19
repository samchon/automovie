# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the stride, plant and release phases with opposite-foot lunge, launch swing through release wrist to follow and opening hand; the compiler solves the stride, throw and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase seconds and a speed aim to the authored target, uses releaseWrist with cited overarm wrist data and armLengths follow, and delegates to performLayered without computing the stride or throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.strideThrow: Composes the stride, plant and release phases with opposite-foot lunge, launch swing through release wrist to follow and opening hand; the compiler solves the stride, throw and ball flight. It promises the foot opposite the throwing hand advanced by the stride and planted before the held ball is let go. The feature case `throw-stride` in `packages/motions/src/executable/cases/feature/throwFeatures.ts` throws the ball held in the right hand with a 0.5 m stride at a chest-height mark 4 m ahead at 8 m/s and requires `plant` before `release` and `release` before the film end, the left sole moving 0.5 m within the site tolerance along the floor from the film start to `plant`, and the right hand gripping the ball at the film start and not at the film end.
