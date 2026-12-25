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

The largest table sizes 65_536 (curves) and 256 (lattice) at `src/internal/render/findFilmLookFault.ts:16-17` state no origin. Repair: state where each limit comes from (for example the texture extent or memory it bounds).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Repair: assert each fault message and a passing look through the public name.

- satisfied: false
