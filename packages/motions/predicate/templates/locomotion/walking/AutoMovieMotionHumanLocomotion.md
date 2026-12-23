# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with the plants of both feet and of the aid's tip, and a `Grip.on` for each hand that holds the aid.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The aid, its hand, each station with its place, turn, seconds, pause and load, the reach and the clearances are parameters. The template orders the plants on one clock and carries the entered places from station to station; the compiler solves the body over them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-aid-walk` asks for `aidReady` before the first plant, for the right hand on the cane's grip at `aidReady` and for a standing end. It refuses until a cane and its timing are supplied. The tests beside the file ask for the order of tip and feet with a walker and with a cane.

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crutchAndWalkerNuances

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two crutches and the feet that walk are the contacts of one `Base.support`, under a `Grip.on` for each hand; in a swing its keys lift the spared leg. The rollator is a `Base.travel` under one `Custody.push` with both handles and a `Mechanism.drive` for each brake lever.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The aids, the spared leg, the stations or the route and the seconds are parameters. The lifts, the lean, the angles of the spared leg, the weight on the aids and the squeeze of the brakes are authored choices in the exported presets `CRUTCHES` and `ROLLATOR`, which an author can replace. Every contact stands to its station as it stood to the walker at the entry, and the walk with the rollator lasts as long as the compiler's travel does. Between them the two crutches bear the whole weight in a swing, half on each.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `locomotion-crutches-swingTo` and `locomotion-crutches-swingThrough` ask for the order of tips and foot, for tips that stay where they stand under the swing and for a spared foot above the floor by 4 centimetres as the body passes. `locomotion-crutches-fourPoint` asks for the order of the four. `locomotion-rollator` asks for both hands on the handles, for wheels that stay at the height of the floor and for a lever that is squeezed, and `locomotion-rollator-seat` for a walker who sits on it afterwards. None has been played. The compiler now refuses posture keys, a second crutch and a foot that never lands beside a bearing in the hand, so the swings are declarations it cannot carry out yet. That the spared foot stays clear for the whole walk is not a bound that the declaration states.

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
