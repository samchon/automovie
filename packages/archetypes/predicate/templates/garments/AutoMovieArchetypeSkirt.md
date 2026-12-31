# src/templates/garments/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` delegates to `src/internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/declareSkirt.ts#declareSkirt` and its owned helpers, composing `@automovie/interface` and public garment primitives. Authored quarter arcs, darts, hem, flare, pockets, zip and block proportions become piece, port, seam, figure, site and limit declarations with no local fitting, geometry, clearance or mass evaluation. Geometry and Physics own cutting, fit and findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` composes the public garment draft primitive with the block result and authored density, fabric and spacing, without local solving, sampling, tolerances, repairs or shape evaluation. Geometry and Physics evaluate the declaration and report findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`fromSections` delegates once to `src/internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/declareSkirtFromSections.ts#declareSkirtFromSections`, composing `@automovie/interface`, owned `declareSkirt` (using `import type { AutoMovieArchetypeSkirt }` with no self-cycle), `AutoMovieArchetypeGarmentDraft.draft` and owned helpers `sectionArc` and `sectionLimits`. Section heights, quarter arcs, ease, controlling profile sections and style fields become symbolic `sum`/`product`/`most`/`least` figure nodes, drop/width limits and block inputs passed unchanged; no section drop, widest-quarter selection, dart intake or panel geometry is evaluated locally. Geometry and Physics evaluate the figures, limits, cut and findings.

- satisfied: true
