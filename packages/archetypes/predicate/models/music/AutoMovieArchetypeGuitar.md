# src/models/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Body, neck and headstock are boxes, and the contacts are six strings between nut and saddle and one bar for every fret. Frets are a repeat spaced by the octave rule, so the compiler finds each stop.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Equal temperament appears as `octave: 12` in the repeat's spacing and not as powers of two written here. A fret's length is what lies between two casts onto the outer strings.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The instrument cases put the twelfth fret at its equal-temperament distance, each stop midway behind its fret and the outer strings at the scale's length. A right-handed guitar is asked for its high string and its lap on `+Z`, a left-handed one for both on `-Z`. The unit test refuses laws that an author tries to supply as dimensions.

- satisfied: true
