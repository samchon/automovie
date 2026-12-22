# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawlDown` onto hands and knees.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds to the palms, onto the knees and of the hold are parameters. An absent hold ends the action at the last contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-crawl-down` asks for `palms` before `down`. The contacts of the palms and knees are not asked by it.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawl` on hands and knees with diagonal limbs.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycles, the stride, the lift, the way down and the seconds of a cycle are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-crawl` asks for `down` before the left hand's second and third lift-off. The distance is not asked. The test beside the file asks for three diagonal cycles after the transfer.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawl` on hands and feet with diagonal limbs.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycles, the stride, the lift, the way down and the seconds of a cycle are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-bear-crawl` asks only for a crouched end. A case has to ask that the knees stay off the floor.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawl` on hands and feet with paired limbs, which leaves standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycles, the stride, the lift, the way down, the seconds of a cycle and the rise are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-inchworm` asks only for a standing end. A case has to ask for the hands walking out before the feet.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One crab walk with its clock from `Base.prepareCrabWalk`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place, the cycles, the lift, the way down and the seconds of a cycle are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-crab-walk` asks for `settled` before `arrived`. Neither the place nor the chest facing up is asked.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.logRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One tumble with its clock from `Base.prepareLogRoll` over a lying base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the half turns or the place and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `floor-log-roll-one-half-turn` and `floor-log-roll-two-half-turns` ask for the events in order, for the trunk on the floor, for the chest down after one half turn and up after two, and for a lying end. The case `floor-log-roll-to-place` asks for the hips over the place at `rolled`. All refuse until the seconds and the lie-down timing are supplied.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` along a route of floor postures.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the hip it goes over, the entry height, the leading knee, the surface and the seconds are parameters. The order of kneeling, sitting on the hip and lying is written in the template for each posture.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-get-up` plays it before the rise and asks for `settled` before `standing`. It refuses until the timing is supplied. The order of the supports on the way down is asked by the test beside the file for a lateral descent.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieDown` from standing, with its hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the hip, the leading knee, the seconds and the hold are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `floor-lie-supine`, `floor-lie-prone` and `floor-lie-lateralLeft` ask for the trunk on the floor at `settled` and for a lying end, and `floor-lie-still` for a lying end. They refuse until the timing is supplied.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitOnFloor

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieStill` to a seat with the legs extended.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hip, the leading knee, the seconds and the hold are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-sit-on-floor` plays it with a rise and asks only for a standing end. It refuses until both timings are supplied. The test beside the file asks for a lowered pelvis that is held.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitCrossLegged

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieStill` to a seat with crossed legs.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hip, the leading knee, the seconds and the hold are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-sit-cross-legged` plays it with a rise and asks only for a standing end. It refuses until both timings are supplied. A case has to ask for the crossed shins.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitSideways

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieStill` to a seat on one hip.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hip, the leading knee, the seconds and the hold are parameters. The feet fold to the side opposite the hip.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-sit-sideways` plays it with a rise and asks only for a standing end. It refuses until both timings are supplied.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` route from the entered posture to the asked one, over a side where it is stated.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the side it goes over, the surface, the seconds and the hold are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `floor-turn-over-*` cases ask for the posture's event before `settled` and for a lying end. The two that end face down also ask for the trunk on the floor and the chest down. They refuse until the timing is supplied.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieOn` from the edge of a surface onto the side or the back, or up again.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, its edge and surface, the posture, the direction, the seconds and the hold are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-lie-on-surface` lies down from the bed's edge and rises again, and asks for `lateral`, `supine` and `settled` in this order. It refuses until the bed and the timing are supplied. Where the body lies on the bed is not asked.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.getUp` through the stages of the route.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The leading side and each stage with its posture and seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-get-up` asks for `settled` before `standing` and for a standing end after lying on the back. It refuses until the route is supplied.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.forwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The roll of this file in the forward direction.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tuck and the four phase lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-forward-roll` asks for `tucked`, `over`, `rolled` and `risen` in this order. It refuses until the tuck is supplied. The direction is not asked by it.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.backwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The roll of this file in the backward direction.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tuck and the four phase lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-backward-roll` asks for `tucked`, `over`, `rolled` and `risen` in this order. It refuses until the tuck is supplied. The direction is not asked by it.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.roll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.roll` from the feet over the back to the feet.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The direction, the tuck and the four phase lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-roll` asks for `tucked`, `over`, `rolled` and `risen` in this order. It refuses until the tuck is supplied. The test beside the file asks that both directions pass over the back.
