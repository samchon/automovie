# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The declaration passes the author's ground, buildings, lifts and placed models to the environment declaration unchanged in intent; admission, placement and support are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 2 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` calls it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Footprint, storeys, walls, doors, windows and passages are declared from the author's choices; the compiler builds openings and checks them.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

In `src/internal/building-openings/constrainDoorDeadbolt.ts:19-45`, three rows work out by hand the room that the deadbolt's thumbturn sweeps at any turn. Repair: declare that room as relations the compiler reads over the thumbturn's joint.

In `src/internal/building-openings/doorClearance.ts:16-31`, the passage's clear width is computed as `width - width cos(swing) - thickness sin(swing)`, a clearance formula. Repair: declare the passage's two ends on the leaf and the jamb and let the compiler measure the width between them.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.building.test.ts` and `src/environments/AutoMovieArchetypeEnvironment.passage.test.ts` and `src/environments/AutoMovieArchetypeEnvironment.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Shaft, car, landing doors and their couplings are declared; travel and interlock are stated as joints and couplings.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 40 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 3 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Called by `src/environments/AutoMovieArchetypeEnvironmentLift.test.ts`. No environment test names `unlocking`, so that part of the promise is unproven. Repair: add a test for each.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A passage is declared by its two endpoints and width; routing and clearance stay with the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 3 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.passage.test.ts` calls it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A placed model and its place are handed on as authored.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 2 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.create.test.ts` and `src/environments/AutoMovieArchetypeEnvironment.model.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentLift.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.terrain

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Ground, ways, water and planting are declared as content; the compiler settles heights and places.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 1 source file it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.support.test.ts` and `src/environments/AutoMovieArchetypeEnvironment.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.tree

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The tree takes its kind's dimensions and is declared through the tree family.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

In `src/internal/vegetation-geometry/treeBiomass.ts:24-60`, a species allometry computes the dry mass of tree and trunk from the trunk's diameter, a mass formula. Repair: give the compiler the species law, or take both dry masses from the author.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.support.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true
