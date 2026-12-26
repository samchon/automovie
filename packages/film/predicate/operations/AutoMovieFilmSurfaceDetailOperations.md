# src/operations/AutoMovieFilmSurfaceDetailOperations.ts#AutoMovieFilmSurfaceDetailOperations.plan

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the caller's settings, camera, each surface's bounding sphere and level errors, the previous state and the elapsed time decide the levels; no surface kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Screen-space error after Luebke et al., "Level of Detail for 3D Graphics" (2003), section 3.3, cited at the implementation; every limit (pixels, lookahead, promotions, demotion) is a caller setting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmSurfaceDetailOperations.test.ts` calls `AutoMovieFilmSurfaceDetailOperations.plan` through the public root over wide and telephoto cameras, unrelated sphere sizes and multi-level and single-level tables.

The same suite introduces surfaces named like inherited object members in both orders. Their first plans agree with a fresh run. Later plans use only their own recorded centres and levels.

- satisfied: true
