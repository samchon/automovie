# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with the plants of both feet and of the aid's tip, and a `Grip.on` for each hand that holds the aid.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The aid, its hand, each station with its place, turn, seconds, pause and load, the reach and the clearances are parameters. The template orders the plants on one clock and carries the entered places from station to station; the compiler solves the body over them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-aid-walk` asks for `aidReady` before the first plant, for the right hand on the cane's grip at `aidReady` and for a standing end. It refuses until a cane and its timing are supplied. The tests beside the file ask for the order of tip and feet with a walker and with a cane.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.locomote` along the stated path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mode, the path, the facing, the gait and the seconds are parameters. An absent wait or hold lasts no time.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `locomotion-travel-walk`, `locomotion-travel-run` and `locomotion-travel-backpedal` ask for `move` before `arrive`, for the root over the last point at `arrive` and for a standing end. What tells a run from a walk is not asked.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.navigate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.locomote` walk within the named floor.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The floor, the place, the gait and the seconds are parameters. The compiler finds the route round holes and obstacles.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-navigate` puts a solid across the straight line and asks for the root over the place at `arrive` and for a standing end. A case has to ask that the body stays clear of the solid.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.turnInPlace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.locomote` that turns by steps.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The heading or the point to face and the seconds are parameters. The compiler chooses the steps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-turn-in-place` asks for the root still over its place at `arrive` and for a standing end. The new heading is not asked.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.sideShuffle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.shuffle` whose second foot leaves after the first has landed.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The travel, the seconds of both feet and the hold are parameters. The compiler picks the nearer foot. An absent hold lasts no time.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-side-shuffle` asks for `follow` before `step1`, for the root over the place and the hips moved by the stated distance at `step1` and for a standing end.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crouchWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.travel` with a lowered pelvis that does not bob.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place, the points on the way, the pace, the pelvis lowering and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-crouch-walk` asks for the root over the place at `arrive` and for a standing end. A case has to ask for the height of the pelvis on the way.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.routeWithStop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.travel` that passes the stop at `resume`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stop, the place, the points on the way, the pace and the seconds of both legs are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-route-with-stop` asks for the root over the stop at `resume`, over the place at `arrive` and for a standing end.
