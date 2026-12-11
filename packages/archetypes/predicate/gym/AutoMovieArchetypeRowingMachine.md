# src/gym/AutoMovieArchetypeRowingMachine.ts#AutoMovieArchetypeRowingMachine.create

## @evidence contracts/development/common.md#meaningful-documentation

Constructs a stationary ergometer with a sliding seat, moving handle, two grips and fixed foot plates in metres.

## @evidence contracts/development/implementation.md#principled-implementation

Concept2's RowErg specifications supply the overall 96-inch length and 24-inch width, plus the standard and tall seat heights. The model sets rail geometry from that footprint and limits travel by the seat's depth and starting position. The seat and handle use independent native sliders along the rail, each matching Box2D's single-axis joint model. [Concept2 RowErg specifications](https://www.concept2.com/ergs/rowerg), [Box2D prismatic joint](https://box2d.org/documentation/group__prismatic__joint.html)

## @evidence contracts/development/implementation.md#efficient-algorithms

The producer admits its stock recipe once. Separate moving parts and affordances reference the same authored transforms through native articulation.
