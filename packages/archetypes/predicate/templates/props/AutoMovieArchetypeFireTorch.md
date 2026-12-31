# src/templates/props/AutoMovieArchetypeFireTorch.ts#AutoMovieArchetypeFireTorch.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFireTorch.part` delegates directly to `declareFireTorchPart` in `src/internal/templates/fire-torch/hand-prop-parts/declareFireTorchPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/fire-torch/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareFireTorchPart` resolves `length`, `diameter`, `headDiameter`, and `kg` via `ownSizes` (dropping `reference.mass` when sizes or `headLength` change) and merges `LIGHT_COLORS.fireTorch`. Using symbolic `MEASURE` expressions (`held = length - headLength`, `shaftRadius`, `headRadius`), it builds two upright cylinders (`shaft` in wood and `head` in fabric with `kgPerM3: HEAD_DENSITY`) dressed via `dressPieces`/`HAND_LIGHT_DRESSES.fireTorch`. Sites expose `grip` (`bodyGrip` on the shaft) and circular `light` at `[0, length, 0]`.

The Model Compiler and geometry/physics engines evaluate cylinder solids, high-detail finishes, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores run in this template.

- satisfied: true
