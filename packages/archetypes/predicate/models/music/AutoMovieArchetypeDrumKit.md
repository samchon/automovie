# src/models/music/AutoMovieArchetypeDrumKit.ts#AutoMovieArchetypeDrumKit.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A right-handed kit is declared as one model: four drums, a hi-hat pair, a ride and a crash cymbal, a throne and two pedals. The beater and the hi-hat's rod each follow their pedal by a declared ratio, so the compiler moves them.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

One division is done here: the hi-hat's gap over the pedal's travel, so that the whole press shuts the cymbals. The beater's gearing is an authored constant, and the kit's layout consists of shares of its spacing and drum sizes.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The drum cases press the kick pedal, close the hi-hat with its rod going down, and stand the snare drum and floor tom clear of the bass drum. The unit test refuses a pedal at the floor and a floor tom that reaches the bass drum.
