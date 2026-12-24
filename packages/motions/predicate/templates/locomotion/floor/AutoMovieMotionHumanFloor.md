# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawlDown` onto hands and knees.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds to the palms, onto the knees and of the hold are parameters. An absent hold ends the action at the last contact.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-crawl-down` asks that both hands reach the floor at `palms` with the shins still over it, and that both hands and both knees bear at `down` with the chest towards the floor. The test beside the file asks for the stated seconds, and that the palms stay in the floor's plane while the knees go down. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawl` on hands and knees with diagonal limbs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycles, the stride, the lift, the way down and the seconds of a cycle are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-crawl` asks for hands and knees on the floor at `down`, for each hand and the opposite knee at the stated lift while the other two bear, in each of three cycles, and for the hips as far ahead as three strides. The tests beside the file ask for the same pairs in the contacts after `crawlDown`, and for one stride a cycle along the entered heading over twelve cycles. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawl` on hands and feet with diagonal limbs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycles, the stride, the lift, the way down and the seconds of a cycle are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-bear-crawl` asks that both knees stay off the floor from `down` to the end, for each hand and the opposite foot at the stated lift while the other two bear, and for the hips two strides ahead. The test beside the file asks for the same pairs in the contacts. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.crawl` on hands and feet with paired limbs, which leaves standing. Broken: `pairing: "paired"` carries both hands at once and then both feet at once, where an inchworm sets one hand after the other. Repair: state the order of the limbs when the crawl takes one, as the `@todo` at the function says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycles, the stride, the lift, the way down, the seconds of a cycle and the rise are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-inchworm` asks for both hands at the stated lift while both feet bear, then for both feet while the hands bear, in each of two cycles, for knees off the floor, for the hips two strides ahead at `rising` and for an upright end. The test beside the file asks for the same pairs in the contacts. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One crab walk with its clock from `Base.prepareCrabWalk`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place, the cycles, the lift, the way down and the seconds of a cycle are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-crab-walk` asks for the chest up at `settled` and `arrived`, for hands and feet on the floor with the hips off it, for each hand at the stated lift together with the opposite foot, and for the hips as far behind as the stated place. The test beside the file asks for the same pairs in the contacts and for the same way. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.logRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One tumble with its clock from `Base.prepareLogRoll` over a lying base.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the half turns or the place and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `floor-log-roll-one-half-turn` and `floor-log-roll-two-half-turns` ask for the events in order, for the trunk on the floor, for the chest down after one half turn and up after two, and for a lying end. The case `floor-log-roll-to-place` asks for the hips over the place at `rolled`. The test beside the file asks for the stated seconds, the side and the turned chest after one half turn to the right. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.goDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` along the stated route of floor postures.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The postures in order with their instants, seconds and touches, the hold, the surface and the manner are parameters. The postures are names, so the compiler finds the joints of each body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-go-down` goes over all fours and the left hip onto the back and asks for the order of the arrivals, for hands and shins on the floor at `hands`, for the right hip above the left one at `hip` and for a level trunk with the chest up at the end. The test beside the file asks for the stated instants and seconds. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.overHip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns one step of a route for `goDown` and plays nothing itself.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the instant and the seconds are parameters. The feet fold to the other side, and the palm and the hip of the stated side touch the floor, which its description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-go-down` uses it and asks for the right hip above the left one at that step. The descents to a side and to the back use it too. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` along a route of floor postures.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the hip it goes over, the entry height, the leading knee, the surface and the seconds are parameters. The order of kneeling, sitting on the hip or on all fours, and lying is written in the template, and `goDown` takes any other order. The postures are names, so the compiler finds the joints of each body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-get-up` plays it before the rise and asks for the trunk on the floor at `settled`. The case `floor-lie-down-from-all-fours` enters low and asks that the hips only go down to the seat and that the body then lies on its left side. The tests beside the file ask for the order of the supports on the way down to a side, to the back and to the front, and that a manner divides every length by its pace. `floor-lie-down-on-mat` goes down onto a mat 5 cm high and asks for a trunk that lies on its top with the chest down. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieDown` from standing, with its hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the hip, the leading knee, the seconds and the hold are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `floor-lie-supine`, `floor-lie-prone` and `floor-lie-lateralLeft` ask for a level trunk on the floor at `settled`, with the chest up, the chest down or the left shoulder under the right one. The case `floor-lie-still` asks that the hold lasts the stated seconds with the head, the hips, the hands and the feet at rest. The test beside the file asks for both sides. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitOnFloor

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieStill` to a seat with the legs extended.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hip, the leading knee, the seconds and the hold are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-sit-on-floor` asks at `settled` for the seat on the floor under an upright trunk and for both thighs and shins stretched ahead with the shins on the floor, then plays a rise to standing. The test beside the file asks for a lowered pelvis that is held. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitCrossLegged

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieStill` to a seat with crossed legs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hip, the leading knee, the seconds and the hold are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-sit-cross-legged` asks at `settled` for the seat on the floor under an upright trunk, for each knee on its own side and for each foot past the other one, then plays a rise to standing. The test beside the file asks for a lowered pelvis that is held. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitSideways

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `lieStill` to a seat on one hip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hip, the leading knee, the seconds and the hold are parameters. The feet fold to the side opposite the hip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-sit-sideways` asks at `settled` for the seat on the floor under an upright trunk, for bent knees and for both feet beside the hips on the side away from the stated hip, then plays a rise to standing. The test beside the file asks for a lowered pelvis that is held. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` route from the entered posture to the asked one, over a side where it is stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the side it goes over, the surface, the seconds and the hold are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `floor-turn-over-supine-to-prone`, `floor-turn-over-supine-to-prone-right` and `floor-turn-over-supine-to-lateral` ask for the body on the shoulder of the stated side on the way, and for the trunk on the floor with the chest down, or on the left side, at `settled`. The case `floor-turn-over-on-surface` turns to the front over the left side on a bed and asks for the trunk on top of the mattress between its edges. The test beside the file turns from the front to the back over the left side. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieOn` from the edge of a surface onto the side or the back, or up again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, its edge and surface, the posture, the direction, the seconds and the hold are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-lie-on-surface` lies down from the bed's edge and rises again. It asks for the trunk on top of the mattress between its two edges, with the chest up and the head at the head end, and for the hips back on the seat they left. The case `floor-lie-on-surface-side` asks the same of a body that stays on its side. The test beside the file asks for the order of the supports both ways. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.getUp` through the stages of the route.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The leading side and each stage with its posture and seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-get-up` asks for the hips more than a thigh's length higher at `standing` than at `settled`, for both feet on the floor and for an upright trunk after lying on the back. The test beside the file asks for the order of the stages, for both planted feet and for the entered stance. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.forwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The roll of this file in the forward direction.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tuck and the four phase lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-forward-roll` asks for the hips over the head at `over`, for the chest down before it and up with the back on the floor after it, and for an upright stand more than a thigh's length ahead. The test beside the file asks for the same turn and way and for the four stated lengths. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.backwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The roll of this file in the backward direction.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tuck and the four phase lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-backward-roll` asks for the chest up with the back on the floor before `over`, for the hips over the head at `over`, for the chest down after it, and for an upright stand more than a thigh's length behind. The test beside the file asks for the same turn and way and for the four stated lengths. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.roll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.roll` from the feet over the back to the feet.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The direction, the tuck and the four phase lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `floor-roll` asks of the forward direction what `floor-forward-roll` asks. The test beside the file asks in both directions for the inverted body at `over`, for the chest and the back on the way that belongs to the direction, for the way gone and for the four stated lengths. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
