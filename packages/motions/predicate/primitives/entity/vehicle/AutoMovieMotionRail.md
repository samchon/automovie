# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The cable's centreline and the run along it are named. The car's place on the cable at each second follows from them in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model is set apart from the course and that is all.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A rising and a level carriage stay on their cable, travel exactly their run at no more than their rate, and a run past the end is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.train

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The members and one course for the first of them make a coupled group. Where each following car stands on the curve is measured along the track by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No car position is subtracted here; the arc distances stay with the cars.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Trains of one, two and three unequal cars stay on their track with every gap kept, travel exactly their run, and a car of no length and a run past the end are refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.tram

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One car with two track points runs from a start to a stop. The speeds between are drawn from the run's limits.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The car's length is given as the span between its two points on the track.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two trams stay on their own tracks, travel exactly their run without backing up or passing their rate, stop, and a run past the end of the track is refused.

- satisfied: true
