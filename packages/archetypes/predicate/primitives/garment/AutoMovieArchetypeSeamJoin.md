# src/primitives/garment/AutoMovieArchetypeSeamJoin.ts#AutoMovieArchetypeSeamJoin.join

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeSeamJoin.join` forwards its arguments to `src/internal/primitives/garment-seam/joinPorts.ts#joinPorts`. The public call in `src/internal/primitives/garment-seam/sewPart.ts#sewPart` uses this operation directly. Sewing pairs the first port in its authored order with a reversed copy of the second. Swapping each second span’s endpoints states its orientation without modifying the caller’s spans. The garment compiler measures and matches stitch lengths.

- satisfied: true
