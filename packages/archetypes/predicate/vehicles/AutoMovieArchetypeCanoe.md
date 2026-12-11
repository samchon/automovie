# src/vehicles/AutoMovieArchetypeCanoe.ts#AutoMovieArchetypeCanoe.create

## @evidence contracts/development/common.md#meaningful-documentation

The canoe provides fixed seats, floor, gunwale and end contacts. Layup and dimensions follow the chosen hull.

## @evidence contracts/development/implementation.md#principled-implementation

One coherent hull owns its layups. Dimension admission runs before body assembly and avoids dependent layup checks when the hull choice itself fails.

## @evidence contracts/development/implementation.md#efficient-algorithms

The selected hull and layup populate a single model and contact record.
