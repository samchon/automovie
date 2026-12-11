# src/vehicles/AutoMovieArchetypeSpacecraft.ts#AutoMovieArchetypeSpacecraft.create

## @evidence contracts/development/common.md#meaningful-documentation

A fictional civilian spacecraft set with an occupiable cabin, rear boarding hatch and forward crew station. The cabin floor is at Y=0, the blunt nose faces +Z and boarding proceeds along +Z from the walkway. The hatch is closed at rest and swings 90 degrees out to -Z on its -X jamb. Two starboard handrails stage a clear glide alongside the crew furniture. Their color and function follow the mobility aid guidance of NASA-STD-3001 Volume 2, sections 8.5.2 and 8.5.5 (https://www.nasa.gov/reference/8-0-architecture-vol-2/#8.5): identifiable handholds give crew contact points to start and stop translating. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createSpacecraftArchetype` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
