# src/generation/AutoMovieHumanTrunkMassPlacement.ts#AutoMovieHumanTrunkMassPlacement.of

## @evidence contracts/development/common.md#meaningful-documentation

Returns the mass apex and wall placement, or a geometry error naming its source, apex or projection.

## @evidence contracts/development/implementation.md#principled-implementation

The local root is derived from the actual trunk chart. An admitted placement keeps a positive projection above its source wall.

## @evidence contracts/development/implementation.md#efficient-algorithms

The original chart is prepared once and the bounded local search runs only the needed root query.
