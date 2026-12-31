# src/geometry/solid/AutoMovieGeometrySolid.ts#AutoMovieGeometrySolid.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolid.combine](../../../src/geometry/solid/AutoMovieGeometrySolid.ts), through [combineSolids](../../../src/internal/shape-term/combineSolids.ts), combines named boxes and cylinders by unions, intersections and ordered differences. It returns the mesh, the faces that each operand owns, the volume, the number of connected parts and the number of handles. A wall thickness hollows a joined box union that fills one cuboid.

An arrangement that the sections cannot settle is refused with a finding on its path, and the answer keeps the operands. Refused are unknown names, empty ranges, open or arbitrary meshes, three cylinder axes, tangent cylinders and coordinates that the local frame cannot hold. The rules come from the operand shapes. The operation knows no model, part or material. No production package calls it yet, so the requested results are those of its public contract.

`src/internal/shape-term/combineSolids.test.ts#separates unresolved curves, tangencies, empty and nonmanifold results with the original operands` compares the refusals through both public entry points. `src/internal/shape-term/combineSolids.test.ts#measures unequal perpendicular cylinders and retains the two curved face owners` checks an unrelated arrangement. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A call makes one mesh and one volume and no membership tree, because `combine` passes no region list. `prepare` passes one and is the positive control. No mass is computed. Connected parts are counted by signed shell volume only when the mesh has more than one piece.
- Shape construction: Reviewed and applied. Equal subtrees of the term are lowered once and repeated cutters count once. Only a face between cells of opposite occupancy is emitted, so inner faces never exist. Each face takes its operand from the first operand whose membership changes the term. Circular caps are triangulated once per disk. The mesh is welded and refused if a face collapses, an edge stays open, windings disagree or a contact is not manifold.
- Spatial queries: Reviewed and applied. A sweep over closed bounds sorted on one axis stops at the first operand beyond the current one, so only operands whose boxes touch are compared, and separate groups never share sections. Touching endpoints count as meeting. Inside a group every section cell tests every operand of that group, and more than one million cells are refused. An index over the operands was not added, because each cell needs the whole membership set. `src/internal/shape-term/combineSolids.test.ts#prunes disjoint operand bounds before narrow comparisons at fixed meeting count` counts the compared pairs.
- Coupling: Reviewed and applied. Groups are independent and nothing is solved. The slab integrals of unequal radii are gathered first, so inner endpoints cancel before an elliptic integral is evaluated. One integral per pair of radii remains.
- Numerical decisions: Reviewed and applied. Contact and nesting of parallel cylinders compare squared distances exactly on the given coordinates. An end plane, offset or endpoint that rounding would move is refused as undecided. Shell orientation uses the exact sign of the volume. A volume that is not positive and finite is refused.
- Approximation: Reviewed and applied. The volume comes from the analytic sections and not from the mesh, so the drawing tolerance does not change it. The small-ratio series stops where its tail is at most the last term, below half an epsilon. A circular seam that moves along two axes strays from its chord by at most √2·r·Δθ²/8, and the samples are chosen so that this stays within `deviation`. Faces that meet share the samples of all active radii. Parallel cylinders use half the deviation for each ring. More than 65,536 samples, or a deviation below 32 epsilons of the coordinates, is refused.

`src/internal/shape-term/combineSolids.test.ts#joins crossed rods without counting the overlap twice in the analytic reference` and `src/internal/shape-term/combineSolids.test.ts#drills through both planar stock faces with a retained circular cut boundary` compare results with analytic solids. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One section arrangement serves the volume, the faces and their owners. Vertices are shared through one position table, and rings, caps and circle relations are made once per disk. No index is built, because nothing in the call asks for points.

The operation keeps nothing between calls. An edit of an operand, the term or the tolerance combines everything again from the input, so an undo gives the first answer. A caller that changes only appearance or density has no reason to call it, because neither is an input. `src/internal/shape-term/combineSolids.test.ts#keeps an eccentric bore under axis permutations, duplicated cuts and later edits` and `src/internal/shape-term/combineSolids.test.ts#regularizes coincident box faces and keeps the closure of occupied cells after edits` check edits. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolid.ts#AutoMovieGeometrySolid.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolid.prepare](../../../src/geometry/solid/AutoMovieGeometrySolid.ts), through [prepareSolidCombination](../../../src/internal/shape-term/prepareSolidCombination.ts), returns the result of `combine` and a reader that tells whether a point lies in the closed solid. The reader answers from the analytic sections and not from the drawn mesh. It serves callers with many points. A caller without points uses `combine`.

Its rules are those of `combine`, and a refused combination returns the same findings without a reader. No production package calls it yet. `src/internal/shape-term/combineSolids.test.ts#indexes separated occupied cells once and restores membership after edits` compares prepared and fresh readers. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One call of [combineSolids](../../../src/internal/shape-term/combineSolids.ts) gives both the result and the occupied sections. A refusal builds no index. No mass is computed.
- Shape construction: Reviewed and applied. The sections are the occupied cells from which the faces were drawn, so no second shape is made. A hollow or bore has no section and needs no test of its own.
- Spatial queries: Reviewed and applied. [prepareSolidMembership](../../../src/internal/shape-term/prepareSolidMembership.ts) splits the sections at the median of the axis on which their centres spread most. Both sides own a shared limit. A leaf compares the point with the box of its section before any exact test. Flat limits are exact, slab limits are rounded inward to the outermost numbers that the slab holds, and round limits are widened by one number or are the nearest number to the exact limit. No representable point of a section is therefore cut off. A point outside every box costs no exact predicate. Sections that overlap on every axis can still all be visited.
- Coupling: Reviewed and applied. A query stops at the first section that holds the point, because sections of one solid need no order. Nothing is solved.
- Numerical decisions: Reviewed and applied. A round side compares squared distances exactly, so points on a wall or a shared face belong to the solid. Flat sides compare given coordinates.
- Approximation: Reviewed, and none is used. The drawing tolerance changes the mesh and never the reader.

`src/internal/shape-term/combineSolids.test.ts#indexes separated occupied cells once and restores membership after edits` compares the coordinate reads of a query with those of a linear scan. No test counts the exact predicates of outside points. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A successful preparation builds one index, and every point query reads it. The index costs one box and one closure per occupied section, which pays only for repeated points. That is why `combine` does not build it.

The reader holds the section limits and copied centres, not the drawing. It keeps no state between queries. An edit prepares a new reader, and the old one still answers for its own input. `src/internal/shape-term/combineSolids.test.ts#indexes separated occupied cells once and restores membership after edits` checks an edit and its undo. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true
