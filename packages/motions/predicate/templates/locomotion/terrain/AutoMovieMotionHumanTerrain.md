# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.mediumWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One walk from `Step.prepareLocomote` along the stated points.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The points, the medium and the gait are parameters. The compiler gives the walk its length and its response to the medium.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `terrain-medium-walk-firm`, `-water`, `-sand` and `-wind` play the same walk through four media. All ask for the hips over the last point at `arrived` and for a standing end. The first asks for the pace of a normal walk in the middle of the way, the other three for less, and the last one for a body that leans into the gale.

Broken: the compiler refuses wind (`locomoteToRoute.ts`), so its case does not play, and the others are written, not run. Repair: play a walk that leans against a wind, as the `@todo` at the function says, then run them all when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with the stated stances, or one for each side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every stance with its contacts, seconds and event is a parameter.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `terrain-support-all-fours` asks for `standing` before `allFours`, for the hands and knees bearing at the second and for the feet off the floor. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with eight stances: palms, freed foot, knee, step, freed knee, feet, freed hands and standing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ledge, the knee that goes onto it, the eight lengths, the lift and the three insets are parameters. The order of the limbs is written in the template, and `support` takes any other order as data.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `climb-scramble-ledge` and `climb-scramble-ledge-left-knee` ask for the order of its events, for both hands on the ledge from `palms` to `feet`, for the stated knee on it from `knee` to `step`, for hips that end as much higher as the ledge is high, for both feet on it and for a standing end. The tests beside the file ask that the palms stay until both feet can take the weight, and that the left knee mirrors the right one. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.slideOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with three stances: braced on the seat and palms, landed on the feet with the palms, and standing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ledge, the three lengths, the time to bear and the two insets are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-slide-off` asks at the end for both feet in contact, for the seat and hands away and for a standing base. The test beside the file asks that the hands stay until the soles bear. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.traverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` whose steps leave and land on numbered footfalls.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each step with its side, place and seconds, the lift, the surface and the settle are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `terrain-traverse-level` and `terrain-traverse-glide` ask for every sole on its place at its footfall, for hips that go on with the last step, for both feet planted at `arrived` and for a standing end. In the last step the first asks for a foot at the stated lift halfway, the second for one that bears and stays on the floor all the way. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.climb` with its ascent and settle on one clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the sizes, the direction, the pattern, the leading foot, the step timing, the rail and the manner are parameters. The compiler times the flight.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The five `terrain-climb-stairs-*` cases go up, down, up with both feet on each tread, up with the left foot first and up with a hand on the rail. They ask for the toe-off and the contact of every step, for the leading sole one riser off the floor at the first contact, for hips that end a whole flight higher or lower, for both feet planted and for a standing end. With the rail the hand stays on it and rises along it. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.stairsWithHandrailOrLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It lays a carriage over the climb of `climbStairs`: the rail is handed to the climb, a box is moved with both grips kept, and the screen of a phone is held by a reach between looks, with the other hand on the rail where one is named.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The clock is as long as the climb the compiler plans. A look goes to the screen or to the tread that the caller names, and nothing works out where a tread lies. Slower steps with a load are the caller's step clock.

Broken: the lean with a box is an authored number of `STAIR_BEARINGS`, and the box does not weigh on the body. Repair: let the held weight act on its holder, as the `@todo` at `Carrying.hanging` asks of the compiler, and take the lean from it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`hazard-stairs-handrail` and `hazard-stairs-box` go up and down, and `hazard-stairs-phone` and `hazard-stairs-phone-rail` go up. All ask for hips that end a whole flight higher or lower. The hand stays on the rail, beside a phone too. The box stays level in both hands, goes up above the highest tread and comes down under a body that leans back. The eyes are on the screen, on the named tread and on the screen again. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.avoidPuddleOrDebris

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Crossing is footwork of five footfalls about the hazard with a look down before the stride, and going round is a travel with one place passed beside the hazard and a glance in its carriage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Half the stated span, the gap and half a sole are added up to place a foot. Whether the legs reach that far is for the compiler, which refuses the stride; the template neither checks it nor offers the other way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Four `hazard-leap-over-*` cases stride over half a metre of water with either foot first, from a stance and at the end of a walk. They ask for every sole at least half a foot away from the water while it bears, for the leading foot at the stated lift halfway over it and for the eyes on it before the stride. The two `hazard-sidestep-*` cases ask for both soles off the whole rectangle of water, for the side that is passed, for a glance at it and for the end of the route. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
