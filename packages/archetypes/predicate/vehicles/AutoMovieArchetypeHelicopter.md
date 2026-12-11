# src/vehicles/AutoMovieArchetypeHelicopter.ts#AutoMovieArchetypeHelicopter.create

## @evidence contracts/development/common.md#meaningful-documentation

A Robinson R44 II-class light helicopter standing on its skids, `+Y` up along its mast and its nose toward `+Z`, as `AutoMovieMotionRotorcraft` reads a rig. The origin is on the ground under the mast. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createHelicopter` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
