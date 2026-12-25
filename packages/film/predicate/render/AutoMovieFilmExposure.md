# src/render/AutoMovieFilmExposure.ts#AutoMovieFilmExposure.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the picture's pixels and the caller's inputs decide the measurement; no subject is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Luminance uses the BT.709 weights and the sRGB transfer function; no other chosen constant enters the value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmExposure.test.ts` calls `AutoMovieFilmExposure.measure` through the public root on a 2x2 multi-subject picture with varied tones, an empty 0x0 picture returning `[]` and a mismatched size asserting `RangeError`.

- satisfied: true
