# src/models/music/AutoMovieArchetypeDjDeck.ts#AutoMovieArchetypeDjDeck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The console declares two platters on cranks, six equalizer knobs, three faders in slots and two cue buttons, each control with its own joint. The author gives the sizes and the travels.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The panel's layout is a table of shares of the console's width and depth. Whether platters, knobs, slots and buttons fit is written as ten linear constraints and judged by the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The deck cases leave a finger's room between neighbouring controls, keep each fader's stem inside its slot and turn the platter clear of the deck. The unit test refuses oversized platters and faders that reach the knobs.

- satisfied: false
