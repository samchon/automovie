# src/vehicles/AutoMovieArchetypeAircraft.ts#AutoMovieArchetypeAircraft.create

## @evidence contracts/development/common.md#meaningful-documentation

A Cessna 172S-class high-wing single-engine aircraft standing on its tricycle gear, `+Y` up and its nose toward `+Z`, as `AutoMovieMotionAircraft` reads a rig. The origin is on the ground midway between the main wheels, under their axle, so a takeoff's rotation pivots the body on its main wheels. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createAircraft` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
