# src/vehicles/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.create

## @evidence contracts/development/common.md#meaningful-documentation

A rapid-transit middle car based on the Southern California Rapid Transit District's 1968 preliminary design, §§I.B and II.C.3–5 and II.C.10 (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf). The origin is centered across and along the car at rail-top height. Y is up, Z runs along the track and +X faces the platform. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createRailCarriageArchetype` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
