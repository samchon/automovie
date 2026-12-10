# src/architecture/AutoMovieEngineBuiltRoute.ts#AutoMovieEngineBuiltRoute.simplify

## @evidence contracts/development/common.md#meaningful-documentation

The description names the input order, the tolerance in metres, the admitted chord and the retained endpoints.

## @evidence contracts/development/implementation.md#principled-implementation

The operation delegates to the same Ramer–Douglas–Peucker reduction as the built environment planner. A caller's clearance test can retain a turn that a chord would cut.

## @evidence contracts/development/implementation.md#efficient-algorithms

The reduction measures each span before deciding whether it needs to split. It measures clearance for a candidate chord only after every omitted point meets the geometric error bound.
