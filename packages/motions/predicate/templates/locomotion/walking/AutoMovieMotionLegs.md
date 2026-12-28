# src/templates/locomotion/walking/AutoMovieMotionLegs.ts#AutoMovieMotionLegs.go

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the way of the trunk and, through `AutoMovieMotionPassage.steps`, the turns of every foot by the authored order, duty, stride and period. Contacts beside the passes hold each foot until its first swing, or until the authored `leaves` where that comes sooner, and after its last pass until the last foot has done its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Footholds, leaving shares and the O(1) trunk waypoints are stated as sums of the authored order, duty, stride and passes, and every moment as a share of the time from the begin to the end of the passes. Every foot declares its own `before` and `after` stands on its cycle member through `AutoMovieMotionPassage.steps`. Broken: the builder compares each authored phase with 0 to decide whether the foot hangs and what its `before` stand states (`src/templates/locomotion/walking/AutoMovieMotionLegs.ts:131,140`). Repair: the compiler decides an empty stand and hanging from the phase.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionLegs.test.ts` plays `go` through the SDK on a walker with six legs: successive plants in the starting frame of the trunk, `sinks`, `near`, `lift`, two values of `duty`, the order of the feet and the continuity of the trunk across a pass. It reads from the declaration that every foot stands until its first swing or `leaves` and from its last pass until the end, that the trunk goes evenly and that a longer period moves every moment. Broken: "a manner draws the period of a legged gait, and a pass advances by its stride" in `AutoMovieMotionLocomotion.manner.test.ts` fails in CI job 161541813975 on `2619dfed0b8`.

- satisfied: false
