# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The cable's centreline and the run along it are named. The car's place on the cable at each second follows from them in the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model is set apart from the course and that is all.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A car goes up a sloping path in a test and must have climbed five metres and gone twenty when it arrives. Its swing under the cable is not declared here.

# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.train

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The members and one course for the first of them make a coupled group. Where each following car stands on the curve is measured along the track by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No car position is subtracted here; the arc distances stay with the cars.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two cars are run and the head has to stay ahead of the tail. A loop or a banked curve is not tested.

# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.tram

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One car with two track points runs from a start to a stop. The speeds between are drawn from the run's limits.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The car's length is given as the span between its two points on the track.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A 40 m run is played: no sideways error, never backing up, the exact distance, and a car at rest after arrival. The tow test uses a tram as its leader.
