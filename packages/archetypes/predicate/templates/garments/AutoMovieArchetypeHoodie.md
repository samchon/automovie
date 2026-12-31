# src/templates/garments/AutoMovieArchetypeHoodie.ts#AutoMovieArchetypeHoodie.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` delegates to `src/internal/templates/garments/AutoMovieArchetypeHoodie/garment-hoodie/declareHoodie.ts#declareHoodie` for the hoodie cut and style and composes the public `AutoMovieArchetypeShirt.block` template without top-level reads across the module boundary. Authored hood, pocket, cord, zip, symbolic `Formula` dimensions (`torso`, `frontDrop`, `stations`, sleeve measures), fabric, density and measure fields map to garment figure, piece, seam, closure, site and limit declarations without local geometry, fit, clearance or mass evaluation. Geometry and Physics evaluate the cut and findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeHoodie.ts#AutoMovieArchetypeHoodie.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates to `declareHoodie` and composes the public `AutoMovieArchetypeShirt.draft` template with the authored location and parameters. Symbolic `Formula` inputs including `stations` and zip slider rest position become figure nodes (`station.<i>`, `zip.rest`) and coordinate references in one `IAutoMovieGarmentDeclaration` without local solving, sampling, tolerances, repairs or mass checks. Geometry and Physics own cutting, fit and findings.

- satisfied: true
