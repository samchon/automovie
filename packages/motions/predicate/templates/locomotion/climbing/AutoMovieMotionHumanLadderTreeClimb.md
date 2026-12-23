# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.dropFromBranch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.fall` and a `Flight.land` over a hanging entry.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hold before release and the recovery are parameters. The compiler times the fall.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-branch-drop` asks for `release`, `land` and `arrive` in this order, for both grips until `release`, for both feet planted at `arrive`, for feet on the ground at the end and for a standing end.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.climb` on a ladder route with a landing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ladder, the rungs, the landing, the holds, the leading side, the facing, the grips and the seconds are parameters. The compiler places every hand and foot.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ladder-access` asks for the first two moves in order, for hips that end higher by the height of the landing, for both feet on it and at its height, for both hands off the ladder at the end and for a standing end. The case `climb-ladder-access-down` starts on the landing and asks for the same way back to the floor.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.climb` on a ladder route.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ladder, the rungs, the holds, the leading side, the facing, the grips and the seconds are parameters. The compiler places every hand and foot.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ladder-up` asks for the first two moves in order, for three limbs on the ladder or the ground from the first hold on, and for three on the ladder once both feet have left the ground. All five digits of each hand lie on a rung from every hold's first instant to its last. Then both ankles are between the third rung and the fourth, both feet are on the ladder and both hands grip it. The case `climb-ladder-down` goes up the same rungs and down again, and asks for feet on the floor and for hips that come down by at least two rungs.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbTree

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.climb` on a route of branches.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tree, the branch or the ground it goes to and the seconds are parameters. The compiler chooses the holds along the branches.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-tree-up` asks for both feet on the tree at the end and for ankles between the first branch and the second. The case `climb-tree-down` climbs that branch and asks for feet on the ground and off the tree after the way back.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
