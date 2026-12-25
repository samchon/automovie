# src/render/AutoMovieFilmExposure.ts#AutoMovieFilmExposure.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the picture's pixels and the caller's inputs decide the measurement; no subject is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Luminance uses the BT.709 weights and the sRGB transfer function; no other chosen constant enters the value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only `src/internal/exposure/exposure.test.ts` calls the internal function. Repair: test it through the public name, with pictures of unrelated sizes and tones, including an empty one.

- satisfied: false
