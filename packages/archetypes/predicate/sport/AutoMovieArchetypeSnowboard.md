# src/sport/AutoMovieArchetypeSnowboard.ts#AutoMovieArchetypeSnowboard.create

## @evidence contracts/development/common.md#meaningful-documentation

A coarse snowboard with distinct binding sites and visible raised ends. The nose is along -Z. The waist, length and stance width follow Burton's 154 cm Custom Camber. Adjacent panels share section vertices. Tip widths, thickness and rise are provisional. Bindings are simple contact pads. https://www.burton.com/en-us/products/mens-burton-custom-camber-snowboard-106881 A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createSnowboardArchetype` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
