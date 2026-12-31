# src/templates/animals/AutoMovieArchetypeSnake.ts#AutoMovieArchetypeSnake.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSnake.part` delegates once to `src/internal/templates/fauna/animal-parts/declareSnakePart.ts#declareSnakePart` with `reference`. It wraps `declareSegmentChainPart` in `profiledAnimalPart` with an explicit `radii` count limit (`least: 2`), mapping consecutive `radii` entries to keyed `head` and `body{i}` links along `-Z` with symbolic segment length (`length / count`), optional `headRadius` override, mass share (`1 / count`), `bend` hinge range, `SNAKE_COLORS`, and `turnedForm` (or authored `drawing`) on `head`. Imports stay within `@automovie/interface`, public primitives, and `src/internal/templates/fauna/`. Authored dimensions, radii, bend, mass, material, and drawing pass unchanged; geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
