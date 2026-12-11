# src/vehicles/AutoMovieArchetypeTransitBus.ts#AutoMovieArchetypeTransitBus.create

## @evidence contracts/development/common.md#meaningful-documentation

Builds a rigid, two-door low-floor city bus for boarding, standing and seated passenger scenes. The origin is at road height under the center of the body. +Z points forward and −X faces the curb in right-hand traffic. Open either door by advancing its leader to half the doorway width, in metres. The threshold and aisle are level with one another. Board the front door toward +X, travel along the aisle and exit the rear door toward −X. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createTransitBusArchetype` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
