# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.IPlanModel.create

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The signature by which a room plan builds one of its models; it declares nothing of its own.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the source reached by the shipped room plans computes mass, support, clearance, fit or placement. The adjustable bench reached by `gymKit` removed its hand-written pad-circle clearance row in `src/internal/load-models/createAdjustableBench.ts` and replaced it with `{ type: "apart", things: ["back-pad"], from: ["seat-pad", ...] }` in `declareAdjustableBench.ts`, checked by the compiler over the back and seat hinges.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` calls it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

One authored model is placed; the compiler decides whether it fits.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 2 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.support.test.ts` and `src/environments/AutoMovieArchetypeEnvironment.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A stated count of table groups and an aisle are declared; the compiler lays them out.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 52 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 10 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.support.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Desk, chair, storage and clearances are declared from a plan the caller can override.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 76 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 21 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Bed, storage and seating are declared from a plan the caller can override.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 68 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 12 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The author's furniture and places are declared as given.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 2 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.support.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.plannedRoom

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A room plan's stated places are declared; a caller overrides any of them.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 3 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` calls it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A stated number of stations and an aisle are declared.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the source it reaches computes mass, support, clearance, fit or placement. In `src/internal/load-models/createAdjustableBench.ts` and `declareAdjustableBench.ts`, the hand-written pad-circle clearance row is removed and replaced by `{ type: "apart", things: ["back-pad"], from: ["seat-pad", ...] }` checked by the compiler over the back and seat hinges.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Counter runs and appliances are declared from a plan the caller can override.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 73 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 25 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Seating and tables are declared from a plan the caller can override.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 74 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 21 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true
