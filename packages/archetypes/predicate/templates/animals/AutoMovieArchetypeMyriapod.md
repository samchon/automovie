# src/templates/animals/AutoMovieArchetypeMyriapod.ts#AutoMovieArchetypeMyriapod.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeMyriapod.part` delegates once to `src/internal/templates/fauna/animal-parts/declareMyriapodPart.ts#declareMyriapodPart`. It composes `AutoMovieArchetypePart`, `AutoMovieArchetypeBlock`, `AutoMovieArchetypeTurned`, `declareLimbChainPart`, and `declareMirrorSymmetry` to declare the `ground` frame, `headBlock` (with `APPARATUS_DRESSES.sheetY` or authored `drawing`), feelers, and keyed repeated body segments carrying paired walking legs and hinges using symbolic segment length (`length / {segment.count}`), mass share (`1 / {segment.count}`), and segment count limit (`least: 2, most: MOST_COPIES`). Repeated segments are stated once rather than expanded per segment. Imports stay within `@automovie/interface`, public primitives, and `src/internal/templates/fauna/`. Geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
