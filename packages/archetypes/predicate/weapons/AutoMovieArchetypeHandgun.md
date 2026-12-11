# src/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create

## @evidence contracts/development/common.md#meaningful-documentation

A handgun as a film prop: a self-loading pistol, a slide over a frame with a grip, a trigger and sights; a revolver, its hammer cocking and its cylinder turning; or a flintlock pistol with the musket's lock. It models no effect. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createHandgunArchetype` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
