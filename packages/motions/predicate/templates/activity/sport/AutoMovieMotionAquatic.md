# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`treadWater` returns one act of the limbs' cycle over its count while the stated frame stays.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Period, curves, phases, cycles and ramp are inputs; adding each limb's phase to its sines only assembles them. `AutoMovieMotionPassage.repeat` delegates duplicate moment checking to the compiler (`AutoMovieMotionPassage.repeat.test.ts`), and `act` places statements into one labelled group without rewriting (`src/internal/statement/labelled.test.ts`, `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAquatic.test.ts` observes the period, knee and elbow values, a mirrored rig, the `stays` frame, and the `ramp` growth from rest through the SDK. `AutoMovieMotionAquatic.manner.test.ts` plays `treadWater` under a manner with two seeds (`per: "body"`), two skill table values, outside-id preservation, and cycle peak/stays checks.

- satisfied: true

# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`swim` returns one act of the repeated strokes along the carrier's way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The strokes and the way are the author's. `AutoMovieMotionPassage.repeat` delegates duplicate moment checking to the compiler (`AutoMovieMotionPassage.repeat.test.ts`), and `act` places statements into one labelled group without rewriting (`src/internal/statement/labelled.test.ts`, `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAquatic.test.ts` plays parts with joints, positions, and contacts and asserts their moments along the carrier's way through the SDK. `AutoMovieMotionAquatic.manner.test.ts` plays `swim` under a manner with two seeds, two skill table values, outside-id preservation, and stroke/carrier checks.

- satisfied: true
