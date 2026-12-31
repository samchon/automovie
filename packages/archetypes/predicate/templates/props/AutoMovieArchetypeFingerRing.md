# src/templates/props/AutoMovieArchetypeFingerRing.ts#AutoMovieArchetypeFingerRing.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFingerRing.part` delegates directly to `declareFingerRingPart` in `src/internal/templates/finger-ring/wearable-geometry/declareFingerRingPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/finger-ring/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareFingerRingPart` resolves `circumference` (defaulting to `publishedSize(FINGER_RING_BANDS.circumference)`), `wire`, and `kg` via `ownSizes` and merges `FINGER_RING_COLORS`. Using symbolic `MEASURE` expressions (`radius = circumference / (2 * Math.PI) + wire / 2` with `Math.PI` as an AST literal), it declares one steel `torusPiece` (`band`) mounted on the endless hinge joint `spin` about `+Z`, `sidesAlike` symmetry pairing `leftGrip` and `rightGrip` across `"x"` over `spin`, and sites `wear`, `grip`, `leftGrip`, and `rightGrip`.

The Model Compiler and geometry/physics engines evaluate torus geometry, circumference-to-radius expressions, endless hinge rotation, symmetry, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores run here.

- satisfied: true
