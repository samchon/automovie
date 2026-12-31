# src/templates/garments/AutoMovieArchetypeCoat.ts#AutoMovieArchetypeCoat.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` delegates to `src/internal/templates/garments/AutoMovieArchetypeCoat/garment-coat/declareCoat.ts#declareCoat` for the coat cut and style, then composes the public `AutoMovieArchetypeShirt.block` template without top-level reads across the module boundary. Authored coat measures, symbolic `Formula` dimensions (including `torso`, `frontDrop`, `belt.level` and `stations`), collar, pocket, zipper, belt and color fields are forwarded into garment figure, piece, seam, closure, site and limit declarations; no geometry, fit, drape, clearance or mass is evaluated locally. The Compiler, Geometry and Physics owners evaluate the cut, seams, dressing fit and findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeCoat.ts#AutoMovieArchetypeCoat.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates to `declareCoat` and composes the public `AutoMovieArchetypeShirt.draft` template with the authored location and measures. Symbolic `Formula` inputs such as `belt.level`, `frontDrop`, `torso`, `stations` and zip slider rest position are emitted as figure nodes (`belt.level`, `station.<i>`, `zip.rest`) and coordinate references into one `IAutoMovieGarmentDeclaration` without local solving, sampling, tolerances, repairs or mass evaluation. The Geometry and Physics owners own cutting, sewing, fitting and findings.

- satisfied: true
