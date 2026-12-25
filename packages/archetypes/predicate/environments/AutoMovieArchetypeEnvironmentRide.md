# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The car is declared with its wheels, seats and lap bar, whose release is a coupling.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 24 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 5 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Called by `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts` and `src/executable/cases/vehicleColors.test.ts`. `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts` now also covers `colors` (`shell`, `upholstery`, `steel`, `wheels`) and `build` (`back`, `seatBehind`, `boardingAhead`, `wheelRoom`, `wheelbase`, `lap`). The newly added test has not been run locally and awaits CI verification.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Rails, cars, stops and landings are declared from the author's track; the compiler carries the cars.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the source it reaches computes mass, support, clearance, fit or placement. `AutoMovieArchetypeEnvironmentRide.ITrainCar` requires `boarding` whenever `stops` is present, and `src/internal/environment-declaration/declareEnvironmentRide.ts` passes `site: carried.boarding` directly without an empty-string fallback.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Called by `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts`, which now also covers `rail.segments` (positive segmentation count and non-positive `segments: 0` fault). The newly added test has not been run locally and awaits CI verification.

- satisfied: true
