# src/templates/garments/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.collar

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`collar` delegates once to `src/internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/collarPart.ts#collarPart`, which composes `@automovie/interface`, public garment primitives and owned helpers in its template directory. Collar body measures (including symbolic `halfNeck` and `torso`) and leaf proportions become piece, figure, unknown, solve, seam, closure, site, solid and limit declarations; no curve evaluation, fit or clearance is computed locally. Geometry owns the cut and fit.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.fitCollar

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`fitCollar` delegates once to `src/internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/fitCollarPart.ts#fitCollarPart`, using `@automovie/interface`, `AutoMovieArchetypeGarmentSeam.join` and the owned `neckReach` helper. Neckline run names, side measures, symbolic `halfNeck`, front/back piece names and lapel condition become seam, length-fitting and figure declarations passed unchanged; no fit length is solved locally. Geometry and Compiler solve the fitting and report findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.cuffs

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`cuffs` delegates once to `src/internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/cuffPart.ts#cuffPart`, composing `@automovie/interface` and `AutoMovieArchetypeGarmentClosure.hardware`. It emits only cuff rim `ledge` sites (`leftCuffEdge`, `rightCuffEdge`, marked `inner` when `rolled` is set) and, when `button` is supplied, button sites and solids through `AutoMovieArchetypeGarmentClosure.hardware` without local geometry, fit or mass evaluation. Geometry and Compiler evaluate the declaration and findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` composes `src/internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/upperBlock.ts#upperBlock` with `AutoMovieArchetypeShirt.draft` and `shirtStyle` (`shirtStyle.ts` uses `import type` and calls owned `collarPart` and `cuffPart` directly with no self-cycle). It collects declared panel ports via `AutoMovieArchetypeGarmentPiece.panel` to expose the four hem or waist ports and optionally wraps the block with `AutoMovieArchetypeGarmentPiece.block`; authored measures and styles pass unchanged and no geometry, fit, clearance or mass is computed locally. Geometry and Physics own cutting, fit and findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates once to `src/internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/declareShirt.ts#declareShirt`, which composes `@automovie/interface`, public garment primitives and owned template helpers. Torso, sleeve, collar, pocket, placket, hem, closure, fabric, density, spacing, symbolic `Formula` inputs (`torso`, `anchorDrop`, `depth`, `halfNeck`, `frontDrop`, `stations`, `levels[i].drop`, sleeve measures) and length-fitting inputs become figures, unknowns, solve steps, pieces, seams, sites, solids and limits. When `anchorDrop` is supplied, every piece placement Y coordinate shifts declaratively by `-anchor.drop` without altering flat charts or sockets; no numeric evaluation, fitting, clearance, drape or mass calculation occurs in the template. Geometry and Physics evaluate the cut and fit and report findings.

- satisfied: true
