# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`treadWater` returns one act of the limbs' cycle over its count while the stated frame stays.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Period, curves, phases, cycles and ramp are inputs; adding each limb's phase to its sines only assembles them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAquatic.test.ts:82-106` observes the period, the knee and elbow values and a mirrored rig, but neither `stays` nor `ramp`. Required: assert the frame that stays and the growth of the movement. The suite was not run in this review.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`swim` returns one act of the repeated strokes along the carrier's way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The strokes and the way are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAquatic.test.ts:62-79` plays one part with joints only; parts with positions or contacts and their moments are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
