# src/architecture/AutoMovieEngineBuiltRoute.ts#AutoMovieEngineBuiltRoute.simplify

## @evidence contracts/development/common.md#meaningful-documentation

The description names the input order, the tolerance in metres, the admitted chord and the retained endpoints.

## @evidence contracts/development/implementation.md#principled-implementation

The operation delegates to the same Ramer–Douglas–Peucker reduction as the built environment planner. A caller's clearance test can retain a turn that a chord would cut.

## @evidence contracts/development/implementation.md#efficient-algorithms

The reduction measures each span before deciding whether it needs to split. It measures clearance for a candidate chord only after every omitted point meets the geometric error bound.

# src/architecture/AutoMovieEngineBuiltRoute.ts#AutoMovieEngineBuiltRoute.plan

## @evidence contracts/development/common.md#meaningful-documentation

The route reports range constraints in metres and names the refused input. An undeclared endpoint space throws with its id. Endpoint placement and frontier findings describe barriers in the built environment.

## @evidence contracts/development/implementation.md#principled-implementation

The planner resolves both endpoint space ids before dimension admission. Independent dimension failures share one result. Once a floor's edge grid has its plan bounds, half the shorter side limits the disk clearance anywhere on that floor. The planner reports the ordinary cramped endpoint before building visibility arcs for a disk beyond that limit. A failed route can reconstruct settled connector and floor legs and extend a clear final sweep toward the goal. The exact requested destination and every blocker stay in the findings.

## @evidence contracts/development/implementation.md#efficient-algorithms

One space index serves both endpoint lookup and lazy floor preparation. Invalid dimensions do no connector geometry or route search. Complete routes share each prepared space floor and the weighted frontier search. Only failed routes use the prepared visibility graph to sample a closer endpoint and retain its checked segments. [Godot's reachable endpoint fallback](https://github.com/godotengine/godot/blob/7c97c297793ce/modules/navigation_3d/3d/nav_mesh_queries_3d.cpp#L358-L420) supplies the approach for this selection.
