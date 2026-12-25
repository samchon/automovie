# src/models/music/AutoMovieArchetypeDjDeck.ts#AutoMovieArchetypeDjDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `build` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/dj-deck/createDjDeckArchetype.ts`, the redundant channel-fader/crossfader constraint row is removed (already enforced by the `apart` relation across joint ends). The remaining `buttonTravel` opening-depth row (`lines 169-174`) and `knobEnd` rotary-stop angle (`lines 80-85, 175-179`) have no physical stop/opening solid to check via `apart`. Repair requires declaring physical stops or opening-depth travel contacts.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/djDeckCases.ts` and `src/models/music/AutoMovieArchetypeDjDeck.test.ts` and `src/executable/cases/instrumentColors.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
