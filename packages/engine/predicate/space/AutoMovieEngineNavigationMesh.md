# src/space/AutoMovieEngineNavigationMesh.ts#AutoMovieEngineNavigationMesh.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The inputs describe a horizontal rectangular XZ domain, mover dimensions and optional crossings. Preparation returns the walking queries or located constraints. The route query reports independent endpoint placement errors in start-to-goal order and identifies a disconnected goal after both endpoints are admitted.

## @evidence contracts/development/implementation.md#principled-implementation

The free region is the inset outer rectangle minus the expanded holes and prisms. Preparing the region and checking link placement require admitted dimensions and shapes. Independent authored link-cost errors can be reported without that geometry, and link endpoints are checked separately when the mesh exists. Endpoint findings keep the requested world positions. On failure the route can stop at the closest rectangle projection that attaches to the origin or a reached node by a clear segment.

Detour's [findPath](https://github.com/recastnavigation/recastnavigation/blob/9f4ce64458dfae86e1239c525ddc219c4e9e06f1/Detour/Source/DetourNavMeshQuery.cpp#L1083-L1098) reconstructs a corridor from its best reached node and marks an incomplete destination. [Godot's corridor search](https://github.com/godotengine/godot/blob/7c97c297793ce/modules/navigation_3d/3d/nav_mesh_queries_3d.cpp#L358-L420) projects the target onto reached polygons. The prepared rectangles here support closed-form projection and the existing sweep certifies the final visibility edge.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads each rectangle once, builds the shared partition once, and caches its fixed query inputs in the prepared result. An invalid geometry never reaches partition construction and authored link findings stop graph preparation. Each route query checks each endpoint once before using the prepared corridor or graph.
