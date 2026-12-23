# src/models/core/AutoMovieArchetypeSoundAbsorption.ts#AutoMovieArchetypeSoundAbsorption.SURFACES

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

It is a table of measured shares and declares no model. How often a sound is thrown back in a room, and how long it takes to die, is worked out by whoever renders the room.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every figure is copied from the published row it names. Only the centre frequencies are written once beside the table and joined to each row by their order. Where 8 kHz was not measured, the band is left out and not guessed.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSoundAbsorption.test.ts` checks the order of the bands, that every share lies between nothing and all, and that carpet and curtains take in far more treble than tiles. It has not run yet.

- satisfied: false

# src/models/core/AutoMovieArchetypeSoundAbsorption.ts#AutoMovieArchetypeSoundAbsorption.MATERIALS

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

It names one measured surface for a material whose construction nobody stated. A room that states its surfaces does not need it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The choice of a surface for each material is a judgement, and the comment says which one was taken. Metals, plastics, leather, paper and foam have no measured row in the source, so they carry `null`; `core/AutoMovieArchetypeSoundAbsorption.ts` needs published figures for them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The same test follows each name to a row of the table. It has not run yet.

- satisfied: false
