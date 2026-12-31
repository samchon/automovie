# src/primitives/media/AutoMovieArchetypeLamp.ts#AutoMovieArchetypeLamp.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates to `src/internal/primitives/lamp/declareLampPart.ts#declareLampPart`. It wraps the supplied emissive leaf in an assembly through public `AutoMovieArchetypePart`, publishes the leaf ports by reference, declares one named channel per authored channel entry, and forwards each authored strength as the factor of the emission outputs for the body and the optional light at the named body port. Omitting channels selects the documented single `lit` channel of factor 1, and an omitted light leaves the light map absent. The loop only maps declaration names to channel and output records; it evaluates no illumination, color, placement, mass or light property. The compiler and `@automovie/render` and geometry appearance paths evaluate the channels, scene lights and emissive look; the builder uses only shared interface types and public part assembly, preserving every authored value and fault.

- satisfied: true
