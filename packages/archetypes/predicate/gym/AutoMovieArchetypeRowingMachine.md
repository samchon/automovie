# src/gym/AutoMovieArchetypeRowingMachine.ts#AutoMovieArchetypeRowingMachine.create

## @evidence contracts/development/common.md#meaningful-documentation

Constructs a stationary ergometer with a sliding seat, moving handle, two grips and fixed foot plates in metres.

## @evidence contracts/development/implementation.md#principled-implementation

The model uses Concept2's documented rail and standard or tall leg dimensions. Its independent prismatic axes run along the rail, following the Box2D prismatic joint API, without introducing a solver. Seat travel ends at the physical rear of the rail.

## @evidence contracts/development/implementation.md#efficient-algorithms

The producer admits its stock recipe once. Separate moving parts and affordances reference the same authored transforms through native articulation.
