# src/primitives/garment/AutoMovieArchetypeGarmentStrap.ts#AutoMovieArchetypeGarmentStrap.strap

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeGarmentStrap.strap` forwards its arguments to `src/internal/primitives/garment-piece/declareStrap.ts#declareStrap`. The public call in `src/internal/primitives/garment-piece/declareSling.ts#declareSling` uses this operation directly. A sling supplies a strip for each strap. GarmentBand.strip keeps explicit free edge names over the two side defaults. GarmentSeam.overlay receives the bottom port for a supplied start and the top port for an end. Missing ends add no overlays. The garment compiler fits the seams.

- satisfied: true
