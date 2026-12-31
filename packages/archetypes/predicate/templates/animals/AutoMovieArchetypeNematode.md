# src/templates/animals/AutoMovieArchetypeNematode.ts#AutoMovieArchetypeNematode.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeNematode.part` delegates once to `src/internal/templates/fauna/animal-parts/declareNematodePart.ts#declareNematodePart`. It wraps `declareSegmentChainPart` in `profiledAnimalPart` with an explicit `taper` count limit (`least: 1`), mapping each `taper` entry to a keyed `link{i+1}` segment along `-Z` with symbolic segment length (`length / count`), scaled `frontRadius`/`backRadius`, mass share (`1 / count`), shared `bend` hinge range, and `ROUND_DRESSES.bar` (or authored `drawing`) on `link1`. Imports stay within `@automovie/interface`, public primitives, and `src/internal/templates/fauna/`. Authored dimensions, taper, bend, mass, material, and drawing pass unchanged; geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
