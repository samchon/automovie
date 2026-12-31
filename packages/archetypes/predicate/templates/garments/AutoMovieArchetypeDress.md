# src/templates/garments/AutoMovieArchetypeDress.ts#AutoMovieArchetypeDress.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates once to `src/internal/templates/garments/AutoMovieArchetypeDress/garment-dress/declareDress.ts#declareDress`, which composes `@automovie/interface`, public garment primitives (`AutoMovieArchetypeGarmentSeam`, `AutoMovieArchetypeGarmentDraft`) and public garment templates (`AutoMovieArchetypeShirt.block`, `AutoMovieArchetypeSkirt.block`) with no top-level cycle reads. Bodice and skirt measures, allowance, fabric, density, spacing and style fields are mapped into pieces, figures, seams, closures, sites and limits; no fit, clearance, drape, mass or geometry is evaluated locally. Geometry and Physics evaluate the cut, fit and findings.

- satisfied: true
