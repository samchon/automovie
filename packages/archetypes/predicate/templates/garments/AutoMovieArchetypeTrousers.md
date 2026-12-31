# src/templates/garments/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` delegates once to `src/internal/templates/garments/AutoMovieArchetypeTrousers/garment-trousers/declareTrousers.ts#declareTrousers`, which composes `@automovie/interface`, public garment primitives and owned helpers. Waist, thigh, leg (including symbolic `Formula` `knee` and `inseam` emitted as `legKnee`/`legInseam` figures), rise, darts (including symbolic `intake`/`depth`/`centre` and `optional` presence gating over runs, handles via `sideRef`, pockets, sites and limits), pocket, fly and block proportions become figures, unknowns, solve steps, pieces, ports, seams, sites and limits; no length fitting, dart intake math, geometry, fit, clearance or mass is solved locally. Geometry and Physics own cutting, solving and findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` composes the public garment draft primitive with the block result and authored density, fabric and spacing, without local solving, sampling, tolerances, repairs or shape evaluation. Geometry and Physics evaluate the declaration and report findings.

- satisfied: true
