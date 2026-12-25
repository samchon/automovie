# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`treadWater` returns one act of the limbs' cycle over its count while the stated frame stays.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Period, curves, phases, cycles and ramp are inputs; adding each limb's phase to its sines only assembles them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAquatic.test.ts` observes the period, knee and elbow values, a mirrored rig, the `stays` frame, and the `ramp` growth from rest through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`swim` returns one act of the repeated strokes along the carrier's way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The strokes and the way are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAquatic.test.ts` plays parts with joints, positions, and contacts and asserts their moments along the carrier's way through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
