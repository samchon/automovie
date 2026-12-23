# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.hang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with a grip of each hand, which ends hanging.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two grips and the hold are parameters. The template states that the hanging body is not balanced over a base of support.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-hang` asks for both hands gripping the rim at the end and for a hanging end. The test beside the file asks for the cuts that keep the grips.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.shimmy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` whose four grips pass from the old pair to the next one, a hand at a time.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both grip pairs, the leading hand and the five phase lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `climb-ledge-shimmy-left` and `climb-ledge-shimmy-right` ask for the four events in order, for each hand to go the whole way to its next grip in its own window and toward the leading side, for the following hand still gripping at `leadRelease`, for both grips at `arrived` and for a hanging end.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with two grips, two foot plants and four posture keys, which ends crouched.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The grips, the footholds, the leading foot, the phase lengths and the four postures are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-mantle` stages a rim with a landing behind it. It asks for the four events in order, for both hands gripping at `bothFeetDown`, for both feet on the landing and at its height from `handsFree` to the end, and for knees that end bent past a right angle.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.climbUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same `Base.support` as the mantle, which ends standing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The grips, the footholds, the leading foot, the phase lengths and the four postures are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-climb-up` stages the same rim and landing. It asks for the four events in order, for both hands gripping at `bothFeetDown`, for both feet on the landing and at its height from `handsFree` to the end, and for hips that end as high over the landing as they began over the ground.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The drop from a branch under its own name and family.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both lengths, the hang before the hands let go and the recovery on the feet, pass to `dropFromBranch` unchanged. Only the name and the family are written here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-drop-down` asks for `release`, `land` and `arrive` in this order, for both grips until `release`, for both feet planted at `arrive`, for feet on the ground at the end and for a standing end.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false
