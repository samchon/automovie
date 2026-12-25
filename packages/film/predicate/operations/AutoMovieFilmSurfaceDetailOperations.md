# src/operations/AutoMovieFilmSurfaceDetailOperations.ts#AutoMovieFilmSurfaceDetailOperations.plan

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the caller's settings, camera, each surface's bounding sphere and level errors, the previous state and the elapsed time decide the levels; no surface kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Screen-space error after Luebke et al., "Level of Detail for 3D Graphics" (2003), section 3.3, cited at the implementation; every limit (pixels, lookahead, promotions, demotion) is a caller setting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only `src/internal/surface-detail/planSurfaceDetail.test.ts` calls the internal function. Repair: test it through the public name, with unrelated cameras, sphere sizes and level tables.

- satisfied: false
