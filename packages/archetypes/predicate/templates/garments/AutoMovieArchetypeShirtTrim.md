# src/templates/garments/AutoMovieArchetypeShirtTrim.ts#AutoMovieArchetypeShirtTrim.collar

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShirtTrim.collar` forwards its arguments to `src/internal/templates/shirt-trim/collarPart.ts#collarPart`. The public call in `src/internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/shirtStyle.ts#shirtStyle` uses this operation directly. The caller supplies the body and collar and includes the lap only for an open, unattached front. The stand and leaf share the neckline through declared seam and fit constraints. Geometry evaluates their curves.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeShirtTrim.ts#AutoMovieArchetypeShirtTrim.cuffs

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShirtTrim.cuffs` forwards its arguments to `src/internal/templates/shirt-trim/cuffPart.ts#cuffPart`. The public call in `src/internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/shirtStyle.ts#shirtStyle` uses this operation directly. A sleeveless cut uses armhole sockets instead. A rolled cuff exposes the inner rim. Each button supplied by an open shirt attaches to the matching cuff through GarmentClosure.hardware. Geometry places the sites and Physics resolves the solids.

- satisfied: true
