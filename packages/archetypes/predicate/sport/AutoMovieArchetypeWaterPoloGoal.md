# src/sport/AutoMovieArchetypeWaterPoloGoal.ts#AutoMovieArchetypeWaterPoloGoal.create

## @evidence contracts/development/common.md#meaningful-documentation

One floating water polo goal for deep water. The front of the aperture is Z = 0, the waterline is Y = 0 and the playing area lies along +Z. The recorded goal mouth is the inside opening from water to crossbar, without counting the posts or the net. Frame and aperture dimensions follow the federation. Net thickness, floats and the assembly mass are staged. A refused construction supplies null and the authored input findings.

## @evidence contracts/development/implementation.md#principled-implementation

The production entry `createWaterPoloGoalArchetype` records the seed, selects the recipe catalogue and admits the applicable authored dimensions before building the model. The named geometry and contact frames use the admitted dimensions together.

## @evidence contracts/development/implementation.md#efficient-algorithms

The draw is shared by the builder and its dimension provenance. One builder constructs the geometry and named sites from that draw.
