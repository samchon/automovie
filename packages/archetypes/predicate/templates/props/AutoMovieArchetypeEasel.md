# src/templates/props/AutoMovieArchetypeEasel.ts#AutoMovieArchetypeEasel.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeEasel.part` delegates directly to `declareEaselPart` in `src/internal/templates/easel/hand-prop-parts/declareEaselPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/easel/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareEaselPart` merges `FRAME`, `reference`, and `params` via `ownSizes` (dropping `reference.mass` when sizes, `canvas`, or `canvasMass` change) and merges `EASEL_COLORS`. It declares front legs (`leg-1`, `leg1`), `crossbar`, rear hinged strut `legBack` (`rodBetween`), `heel` sphere, and `ledge` dressed with `EASEL_DRESS`. When `params.canvas` is absent, it declares a fabric `canvas` box (with `kg: params.canvasMass ?? 0.6`) and its `canvas` face site; when `params.canvas` is supplied, it mounts the caller's part as the `canvas` component at `[0, bottom, 0]` forwarding its `canvas` site. Hinge `fold` swings `[0, 90]` with a stop declaration against the rear leg plane. Ground sites expose `leftFoot`, `rightFoot`, and hinged `backFoot`.

The Model Compiler and geometry/physics engines evaluate strut/box geometry, stop plane limits, slot mounting, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores occur.

- satisfied: true
