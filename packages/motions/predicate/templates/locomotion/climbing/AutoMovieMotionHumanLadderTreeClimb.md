# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.dropFromBranch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.fall` and a `Flight.land` over a hanging entry.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hold before release and the recovery are parameters. The compiler times the fall.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-branch-drop` asks for `release`, `land` and `arrive` in this order, for both grips until `release`, for both feet planted at `arrive` and for a standing end.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.climb` on a ladder route with a landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ladder, the rungs, the landing, the holds, the leading side, the facing, the grips and the seconds are parameters. The compiler places every hand and foot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ladder-access` asks for the first two moves in order, for hips that end higher, for both hands off the ladder at the end and for a standing end. The way down from the landing has no case.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.climb` on a ladder route.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ladder, the rungs, the holds, the leading side, the facing, the grips and the seconds are parameters. The compiler places every hand and foot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-ladder-up` asks for the first two moves in order, for hips that end higher and for both hands gripping the ladder at the end. A descent has no case.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbTree

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.climb` on a route of branches.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tree, the branch or the ground it goes to and the seconds are parameters. The compiler chooses the holds along the branches.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-tree-up` asks for hips that end higher and for both feet in contact at the end. It does not ask that the contact is the branch, and a descent has no case.
