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

No expression in the source it reaches computes mass, support, clearance, fit or placement. The deadbolt thumbturn's clearance against the hardware and frame is declared as `apart` relations in `src/internal/building-openings/declareDoor.ts`, and a hinged door's clear `aperture` width is measured by the compiler between declared anchors (`constrainDoorDeadbolt.ts` and `doorClearance.ts` were removed).

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.building.test.ts` and `src/environments/AutoMovieArchetypeEnvironment.passage.test.ts` and `src/environments/AutoMovieArchetypeEnvironment.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`. They expect findings for what cannot be placed or supported. Door declaration source changed after that run and has not been re-run locally.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Shaft, car, landing doors and their couplings are declared; travel and interlock are stated as joints and couplings.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

No expression in the 40 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 3 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Called by `src/environments/AutoMovieArchetypeEnvironmentLift.test.ts`, which passed in CI run 51805852049 at `5800ea4073` and now also covers `unlocking` (default 0.35 m and custom 0.2 m landing-door coupling zones). The newly added `unlocking` test has not been run locally and awaits CI verification.

- satisfied: true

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

No expression in the source it reaches computes mass, support, clearance, fit or placement in declaration code. The tree's published Jenkins (2003) dry-mass and trunk-mass relations in `src/internal/vegetation-geometry/TREE_BIOMASS.ts` are declarative `IAutoMovieModelLaw` constants on `draw.choices.kind.options` evaluated by the compiler's S0a `drawModel`/`modelLaw` (`treeBiomass.ts` was removed).

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

`src/environments/AutoMovieArchetypeEnvironment.support.test.ts` and `src/environments/AutoMovieArchetypeEnvironmentTerrain.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. They expect findings for what cannot be placed or supported. Engine packages changed after that run and were not run again.

- satisfied: true
