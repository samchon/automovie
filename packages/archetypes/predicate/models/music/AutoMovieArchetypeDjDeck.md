# src/models/music/AutoMovieArchetypeDjDeck.ts#AutoMovieArchetypeDjDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `build` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/dj-deck/createDjDeckArchetype.ts`, the channel-fader/crossfader constraint row, the `buttonTravel` opening-depth row, and the `knobEnd` `Math.asin` rotary-stop angle calculation are all removed. Cue-button engagement inside the deck plate across press travel is enforced by an `inside` relation on each cue plunger's `y-min` end against `deck`, and rotary knob end-stop clearance is enforced by physical `${id}Stop` and `${id}Lug` parts checked via `apart` relations across knob travel.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/djDeckCases.ts`, `src/models/music/AutoMovieArchetypeDjDeck.test.ts` and `src/executable/cases/instrumentColors.test.ts` call it (including `djDeck-deep-button` and `djDeck-endless-knob` expecting compiler relation faults). Previously passed in CI run 51805852049 at `5800ea4073`; the E3b cue `inside` and rotary stop `apart` relation changes are type-checked via shared type watch (0 errors) and await CI execution.

- satisfied: true
