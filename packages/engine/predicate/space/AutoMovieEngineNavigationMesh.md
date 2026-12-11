# src/space/AutoMovieEngineNavigationMesh.ts#AutoMovieEngineNavigationMesh.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The inputs describe a horizontal rectangular XZ domain, mover dimensions and optional crossings. Preparation returns the walking queries or located constraints. The route query reports independent endpoint placement errors in start-to-goal order and identifies a disconnected goal after both endpoints are admitted.

## @evidence contracts/development/implementation.md#principled-implementation

The free region is the inset outer rectangle minus the expanded holes and prisms. Preparing the region and checking link placement require admitted dimensions and shapes. Independent authored link-cost errors can be reported without that geometry, and link endpoints are checked separately when the mesh exists. A route's endpoint findings carry the actual world positions. The existing corridor or visibility search runs only when both endpoints are on the mesh.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads each rectangle once, builds the shared partition once, and caches its fixed query inputs in the prepared result. An invalid geometry never reaches partition construction and authored link findings stop graph preparation. Each route query checks each endpoint once before using the prepared corridor or graph.
