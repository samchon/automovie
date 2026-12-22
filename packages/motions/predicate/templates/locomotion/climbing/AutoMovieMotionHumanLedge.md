# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.hang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with a grip of each hand, which ends hanging.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two grips and the hold are parameters. The template states that the hanging body is not balanced over a base of support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-hang` asks for both hands gripping the rim at the end and for a hanging end. The test beside the file asks for the cuts that keep the grips.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.shimmy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` whose four grips pass from the old pair to the next one, a hand at a time.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both grip pairs, the leading hand and the five phase lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `climb-ledge-shimmy-left` and `climb-ledge-shimmy-right` ask for the four events in order, for each hand to travel in its own window, for the following hand still gripping at `leadRelease`, for both grips at `arrived` and for a hanging end.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with two grips, two foot plants and four posture keys, which ends crouched.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The grips, the footholds, the leading foot, the phase lengths and the four postures are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-mantle` asks for the four events in order, for both hands gripping at `bothFeetDown`, for both feet in contact at `handsFree` and for a crouched end.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.climbUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same `Base.support` as the mantle, which ends standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The grips, the footholds, the leading foot, the phase lengths and the four postures are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-climb-up` asks for the four events in order, for both hands gripping at `bothFeetDown`, for both feet in contact at `handsFree` and for a standing end.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The drop from a branch under its own name and family.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both lengths, the hang before the hands let go and the recovery on the feet, pass to `dropFromBranch` unchanged. Only the name and the family are written here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ledge-drop-down` asks for `release`, `land` and `arrive` in this order, for both grips until `release`, for both feet planted at `arrive` and for a standing end.
