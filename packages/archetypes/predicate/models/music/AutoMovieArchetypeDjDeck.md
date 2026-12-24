# src/models/music/AutoMovieArchetypeDjDeck.ts#AutoMovieArchetypeDjDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The console declares two platters on cranks, six equalizer knobs, three faders in slots and two cue buttons, each control with its own joint. The author gives the sizes and the travels.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The panel's layout, deck, rims, caps and the room between knobs are inputs of the build with authored defaults. Relations keep platters, faders, knobs and buttons clear of one another at both ends of each fader. Five constraints in `createDjDeckArchetype.ts` keep the platters over the console, a pressed button in the deck, a knob short of a full turn and a channel fader's end out of the crossfader's way. The last stands in for a relation that moves two joints at once. They are particular to this model and leave when a general check refuses the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The deck cases leave a finger's room between neighbouring controls, keep each fader's stem inside its slot and turn the platter clear of the deck. The unit test refuses oversized platters and faders that reach the knobs. The refusals by relation and a larger console have not run yet.

- satisfied: false
