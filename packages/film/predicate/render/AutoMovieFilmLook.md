# src/render/AutoMovieFilmLook.ts#AutoMovieFilmLook.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared look (stops, curves, lattice) and the input colour decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Tetrahedral lattice interpolation after Kasson et al. (1995), cited at the implementation; `DARK = 1e-37` (`src/internal/render/applyFilmLook.ts:76`) states its purpose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only `src/internal/render/applyFilmLook.test.ts` calls the internal function (the public namespace is used there for a type). Repair: test it through the public name, with curve-only, lattice-only and combined looks of unrelated sizes.

- satisfied: false

# src/render/AutoMovieFilmLook.ts#AutoMovieFilmLook.findFault

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared look decides the message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The maximum table dimensions `MAX_CURVE_SIZE = 65_536` (1D curves) and `MAX_LATTICE_SIZE = 256` (3D lattice) cite the Adobe Cube LUT Specification 1.0 and document their GPU/memory bounds at `src/internal/render/findFilmLookFault.ts`; out-of-range sizes return a descriptive fault string.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Repair: assert each fault message and a passing look through the public name.

- satisfied: false
