# src/sport/AutoMovieArchetypeTransitionRack.ts#AutoMovieArchetypeTransitionRack.create

## @evidence contracts/development/common.md#meaningful-documentation

One bay of a triathlon transition rack: a horizontal bar on two A-frame ends. Its origin is on the ground at the middle of the bay, the bar runs along X and the bicycles stand along +Z and -Z of it. A bicycle racks by its saddle nose on the bar's top (`bar`), the arrangement World Triathlon allows where the race racks by the saddle. The bar's height is authored so the saddle rests on it with both wheels on the ground. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createTransitionRackArchetype` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
