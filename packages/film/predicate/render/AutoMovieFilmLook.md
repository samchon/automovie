# src/render/AutoMovieFilmLook.ts#AutoMovieFilmLook.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared look (stops, curves, lattice) and the input colour decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Tetrahedral lattice interpolation after Kasson et al. (1995), cited at the implementation; `DARK = 1e-37` (`src/internal/render/applyFilmLook.ts:76`) states its purpose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmLook.test.ts` calls `AutoMovieFilmLook.apply` through the public root on curve-only, lattice-only, stops-indexed and combined looks of unrelated table sizes.

- satisfied: true

# src/render/AutoMovieFilmLook.ts#AutoMovieFilmLook.findFault

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared look decides the message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The maximum table dimensions `MAX_CURVE_SIZE = 65_536` (1D curves) and `MAX_LATTICE_SIZE = 256` (3D lattice) cite the Adobe Cube LUT Specification 1.0 and document their GPU/memory bounds at `src/internal/render/findFilmLookFault.ts`; out-of-range sizes return a descriptive fault string.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmLook.test.ts` calls `AutoMovieFilmLook.findFault` through the public root, asserting `null` on a valid look and each fault message (empty look, reversed stops, curve/lattice size bounds, value length mismatch, invalid channel range).

- satisfied: true
