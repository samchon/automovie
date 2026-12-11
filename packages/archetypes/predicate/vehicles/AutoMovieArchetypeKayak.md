# src/vehicles/AutoMovieArchetypeKayak.ts#AutoMovieArchetypeKayak.create

## @evidence contracts/development/common.md#meaningful-documentation

The kayak hull faces +Z at the waterline and provides its cockpit and footbrace surfaces. Fixed dimensions outside the recipe are reported together.

## @evidence contracts/development/implementation.md#principled-implementation

The fixed stock bands admit the complete base geometry before the deck and cockpit are placed.

## @evidence contracts/development/implementation.md#efficient-algorithms

The hull and its contacts are emitted once after admission.
