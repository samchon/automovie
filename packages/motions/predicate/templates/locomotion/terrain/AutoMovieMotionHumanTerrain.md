# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.mediumWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One walk from `Step.prepareLocomote` along the stated points.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The points, the medium and the gait are parameters. The compiler gives the walk its length and its response to the medium.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `terrain-medium-walk-firm`, `terrain-medium-walk-water` and `terrain-medium-walk-sand` ask for the hips over the last point at `arrived` and for a standing end. That water or sand changes the gait is not asked.

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with the stated stances, or one for each side.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every stance with its contacts, seconds and event is a parameter.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `terrain-support-all-fours` asks for `standing` before `allFours`, for the hands and knees bearing at the second and for the feet off the floor. It refuses until the seconds are supplied.

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with eight stances: palms, freed foot, knee, step, freed knee, feet, freed hands and standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ledge, the eight lengths, the lift and the three insets are parameters. The order of the limbs is written in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-scramble-ledge` asks for `handsFree` before `stance3`, for hips that end higher, for both feet in contact and for a standing end. The test beside the file asks that the palms stay until both feet can take the weight.

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.slideOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with three stances: braced on the seat and palms, landed on the feet with the palms, and standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ledge, the three lengths, the time to bear and the two insets are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `climb-slide-off` asks at the end for both feet in contact, for the seat and hands away and for a standing base. That the hands stay until the soles bear is asked by the test beside the file.

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.traverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` whose steps leave and land on numbered footfalls.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each step with its side, place and seconds, the lift, the surface and the settle are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `terrain-traverse-level` and `terrain-traverse-glide` ask for the footfalls in order, for hips that travel, for both feet planted at `arrived` and for a standing end. That the sliding foot stays loaded is not asked by them.

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.climb` with its ascent and settle on one clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the direction, the pattern, the step timing, the rail and the manner are parameters. The compiler times the flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `terrain-climb-stairs-*` cases ask for the first toe-off, the first tread contact and `arrived` in this order, for both feet planted and for a standing end. They refuse until the step timing is supplied, and the hand on a rail has no case here.

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.stairsWithHandrailOrLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It lays a carriage over the climb of `climbStairs`: the rail is handed to the climb, a box is moved with both grips kept, and the screen of a phone is held by a reach between looks.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The clock is as long as the climb the compiler plans. Slower steps with a load are the caller's step clock, and the lean with a box is an authored number of a table, not found from its weight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three cases go up with a hand on the rail, a box and a phone. They have not been played. Going down has no case, and the clearance of the box over the treads has no promise.

# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.avoidPuddleOrDebris

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Crossing is footwork of five footfalls about the hazard with a look down before the stride, and going round is a travel with one place passed beside the hazard and a glance in its carriage.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Half the stated span, the gap and half a sole are added up to place a foot. Whether the legs reach that far is for the compiler, which refuses the stride; the template neither checks it nor offers the other way.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Cases stride over half a metre of water and pass a puddle on either side; none has been played. The stride starts from standing, so going on from a walk without a stop has no case.
