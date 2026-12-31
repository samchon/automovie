# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.zipper

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two closed rings with any numbers of vertices are joined by one strip of triangles. The ring whose next phase is smaller advances, and the lower ring advances first at equal phases. A ring of one vertex closes the other with a fan. An empty ring gives no strip.

[AutoMovieGeometryLoftTopology.zipper](../../../src/geometry/loft/AutoMovieGeometryLoftTopology.ts) calls [zipper](../../../src/internal/loft/engineLoftTopology/zipper.ts), which orders each ring with [ascending](../../../src/internal/loft/engineLoftTopology/ascending.ts).

The input is the vertex indices of both rings, their phases in radians and the buffer of the caller. The result is the connection of two neighbouring sections of a loft, or of a section and a point. The caller keeps its positions, units, normals and seams. The rule reads indices and phases only, so it holds for any pair of rings and names no model. The connection of a lofted mesh belongs to the shapes of Geometry.

Phases alone cannot tell a triangle that folds in space. [stitchLoftCollar](../../../src/internal/loft-solid/stitchLoftCollar.ts) has to refuse such a triangle in its chart and then take the other ring, so it follows another rule. [meshSections](../../../src/internal/section-form/meshSections.ts) joins rings of equal count by their index and needs no phases.

The focused local check passed. The last one has a ring of one vertex on either side.

`src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#an empty zipper leaves the prefix and the opposite phases untouched`

`src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#zips unequal rings across the seam and advances the lower ring on a tie`

`src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#zips arbitrary ring counts and wrapped multi-turn phases into exact triangle bands`

`src/internal/loft/engineLoftTopology/zipper.test.ts#closes a ring onto a ring of one vertex with a fan`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation appends indices only. It computes no position, normal or mass.
- Shape construction: Reviewed and applied. Rings of m and n vertices take m + n steps and give m + n triangles, or fewer where a step does not move. Resampling both rings to a common count would add vertices up to the least common multiple of m and n. A step between two uses of one vertex would repeat an index, so it is skipped.
- Spatial queries: Reviewed and applied. Two cursors merge two ordered lists. Sorting all m + n phases together would add comparisons.
- Coupling: Reviewed and rejected. Only the next phase of each ring decides a step.
- Numerical decisions: Reviewed and rejected. Phases are compared after reduction to one turn. No geometric sign is decided, so the strip can contain faces without area where the ring points coincide.
- Approximation: Reviewed and rejected. The strip keeps the given vertices and their order.

The public case checks the triangle count and the ring of each index for three pairs of counts. Each step keeps one end of the last rung and starts the next one, and the last rung is the first. Every rung therefore belongs to two triangles and every ring edge to one. No case counts them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each ring is reduced and searched for its first vertex once per call. The caller owns the index buffer, and the operation only appends to it. A changed phase needs a new strip. The strip depends on the phases and first indices alone, so an undo gives the former strip. No case changes and restores a phase.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.cap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An existing apex closes a ring with one triangle per edge. A top cap reverses the two ring vertices of each triangle against a bottom cap.

[AutoMovieGeometryLoftTopology.cap](../../../src/geometry/loft/AutoMovieGeometryLoftTopology.ts) calls [cap](../../../src/internal/loft/engineLoftTopology/cap.ts). [tessellateGround](../../../src/internal/graded-ground/tessellateGround.ts) closes a cut piece of ground with it where no corner sees all the others. Terrain drawing and the tessellation of surfaces both draw their ground through that function. [resolvePartLayers](../../../src/internal/part-model/resolvePartLayers.ts) closes both ends of a layered cylinder with it. The fan reads indices only and knows no loft, ground or part.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#appends bottom and top cap fans with opposite winding`

`src/internal/loft/engineLoftTopology/cap.test.ts#reverses each triangle for a top cap and appends to existing indices`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation appends 3n indices for n edges. It computes no position and no mass.
- Shape construction: Reviewed and applied. The apex already exists, so no vertex is added. The indices go straight to the buffer of the caller.
- Spatial queries: Reviewed and rejected. The ring order names both ends of each edge.
- Coupling: Reviewed and rejected. Each triangle depends on one edge, the apex and the side.
- Numerical decisions: Reviewed and rejected. The operation reads no coordinate and decides no sign.
- Approximation: Reviewed and rejected. The fan only connects given vertices. An apex that does not see the whole ring gives folded faces, which the caller must exclude.

The cases compare the exact index triples of a triangle and a square. No case checks the winding against the normal of a placed ring.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is prepared or kept. A changed apex or ring needs new indices. They depend on the arguments alone, so an undo gives the former indices. The internal case checks that existing indices stay. No case changes the apex and restores it.

- satisfied: true
