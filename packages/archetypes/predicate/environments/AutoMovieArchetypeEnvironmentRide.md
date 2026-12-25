# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The car is declared with its wheels, seats and lap bar, whose release is a coupling.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 24 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 5 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Called by `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts` and `src/executable/cases/vehicleColors.test.ts`. No environment test names the car's `colors` and its build's `back`, `seatBehind`, `boardingAhead`, `wheelRoom`, `wheelbase` and `lap`, so that part of the promise is unproven. Repair: add a test for each.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Rails, cars, stops and landings are declared from the author's track; the compiler carries the cars.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

In `src/internal/environment-declaration/declareEnvironmentRide.ts:66`, a stop takes `carried.boarding ?? ""`, a silent fallback to an empty site name. Repair: require `boarding` on a car that has stops and report it otherwise.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Called by `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts`. No environment test names a rail's `segments`, so that part of the promise is unproven. Repair: add a test for each.

- satisfied: false
