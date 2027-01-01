# src/primitives/garment/AutoMovieArchetypeGarmentFastening.ts#AutoMovieArchetypeGarmentFastening.hardware

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeGarmentFastening.hardware` forwards its arguments to `src/internal/primitives/garment-closure/declareHardware.ts#declareHardware`. The public call in `src/internal/primitives/garment-closure/declareZipper.ts#declareZipper` uses this operation directly. For the zipper fixture the hardware carries one supplied site and one body. solidAt binds the body to the site id and the site condition governs the solid. Shape and mass stay authored values for garment compilation and Physics.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentFastening.ts#AutoMovieArchetypeGarmentFastening.lacing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeGarmentFastening.lacing` forwards its arguments to `src/internal/primitives/garment-closure/declarePairs.ts#declarePairs`. The public call in `src/internal/primitives/garment-closure/declareZipper.ts#declareZipper` uses this operation directly. The zipper passes ordered tooth pairs. Each pair becomes one closure with the original endpoints and an indexed id. A single minimum count limit includes the supplied length, even for an empty list. The garment compiler reports a missing pair and resolves the closure positions.

- satisfied: true
