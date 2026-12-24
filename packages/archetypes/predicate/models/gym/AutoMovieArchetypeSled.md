# src/models/gym/AutoMovieArchetypeSled.ts#AutoMovieArchetypeSled.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A flat base with two upright poles is pushed by its poles and loaded on its deck. The weight is that of the empty sled, and plates are the scene's to add.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The named sled gives the footprint, height and mass that the author leaves out. The author states the poles, whose own mass the compiler takes out of the total. The model states that both poles stand wholly on the base and apart and that the grips stay above it, and the compiler reads it from the built parts. One row keeps the poles' weight within the sled's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A mechanism test weighs both named models with the poles as part of the total. Unit tests build both and a sled of an author's own, state one size over a named sled's, and report poles that miss the base, grips in the deck and poles heavier than the sled. The gym case spaces the handles and reads the sled's three sizes. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
