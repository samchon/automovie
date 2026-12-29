# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The car is declared with its wheels, seats and lap bar, whose release is a coupling.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 24 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 5 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The record at `83bf37c29e6` names `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts` and `src/executable/cases/vehicleColors.test.ts`. It records no run of the added `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts` checks for `colors` (`shell`, `upholstery`, `steel`, `wheels`) and `build` (`back`, `seatBehind`, `boardingAhead`, `wheelRoom`, `wheelbase`, `lap`).

The old `src/environments/` paths no longer exist in Archetypes. The place ledger assigns this model to `AutoMovieArchetypeCoasterCar.create`. Archetypes must verify the build and finish controls through that caller.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Rails, cars, stops and landings are declared from the author's track; the compiler carries the cars.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the source it reaches computes mass, support, clearance, fit or placement. `AutoMovieArchetypeEnvironmentRide.ITrainCar` requires `boarding` whenever `stops` is present, and `src/internal/environment-declaration/declareEnvironmentRide.ts` passes `site: carried.boarding` directly without an empty-string fallback.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The record at `83bf37c29e6` names `src/environments/AutoMovieArchetypeEnvironmentRide.test.ts` but records no run checking a positive `rail.segments` count and rejection of zero.

The old `src/environments/` paths no longer exist in Archetypes. The place ledger assigns this operation to `AutoMovieEnvironmentRide.trackedRide`. Environments must trace the inputs to the current callers and verify them against that operation.

- satisfied: false
