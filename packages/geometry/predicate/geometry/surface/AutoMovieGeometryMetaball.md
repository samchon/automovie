# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.IPrepared.density](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [evaluateMetaball](../../../src/internal/metaball/evaluateMetaball.ts), returns the density of a compact cubic field at a point. It serves callers that need no gradient. Recovery reads it to [test coverage](../../../../recovery/src/internal/metaball-fitting/measureMetaballCoverage.ts) and to [measure a replayed mesh](../../../../recovery/src/internal/metaball-fitting/reconstructMetaballs.ts). The operation knows only centres, radii and strengths.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#keeps density-only reads identical across hierarchy changes and edits` compares it with `sample`. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No derivative, normal or face is computed. `sample` is the control that computes derivatives.
- Shape construction: Reviewed, and it does not apply. The field law gives the value without a mesh.
- Spatial queries: Reviewed and applied. The walk skips every box that does not hold the point. The boxes are rounded outward, so no element that reaches the point is skipped. A point outside all supports reads the root box and no element. A point inside all supports reads every element, which the law requires.
- Coupling: Reviewed and applied. Every element adds its own term and nothing is solved. The left-first order fixes the order of the sum, so equal inputs give equal results.
- Numerical decisions: Reviewed and applied. Within 16 epsilons of a support's edge, rounding can hide the sign of the gap. There [metaballBoundaryGap](../../../src/internal/metaball/metaballBoundaryGap.ts) subtracts exactly and rounds once, so a strong element cannot vanish inside its own support.
- Approximation: Reviewed, and none is used. The law is evaluated directly, and each operation of the sum is rounded once.

The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every point reads the hierarchy that `prepare` built. No point builds an index or reads the model again. An edit prepares a new reader, and the old reader keeps its own copy of the coefficients.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#metaball preparation captures one center per support and shares each hierarchy across probes` counts builds and reads over many points, an edit and its undo. `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#never re-reads source coefficients during point or extraction queries` checks the copy. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.extract

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.IPrepared.extract](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [extractMetaball](../../../src/internal/metaball/extractMetaball.ts), draws the surface of density one on a lattice of the given step, with normals from the field. An exhausted limit, a stationary point on the surface, an unsound mesh, an empty field and a cell that may hide a crossing each have their own finding. A mesh with an open question is returned with its finding, so the caller can inspect it. The operation states that sampling does not prove the topology of the continuous surface.

Its production caller is the Recovery [replay of saved fields](../../../../recovery/src/internal/metaball-fitting/reconstructMetaballs.ts), which passes the step and limits of its own caller and reports every finding.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#distinguishes a connected blend and two independent closed components` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#refuses unsafe grids and exhausted budgets without returning open surfaces` check results and refusals. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No area or mass is computed. The enclosed volume is summed once, because its sign proves the winding. The tile records and the second copy of the mesh serve only later extractions. They are skipped when `retain` is false, as in the Recovery replay, or when a limit is set. A default extraction makes them and is the positive control. The crossing test stops at the first crossing, because one refuses the mesh.
- Shape construction: Reviewed and applied. Lattice corners and edge crossings are computed once and shared across cells and tiles, so no weld joins the pieces. Face winding follows the inner corner and normals follow the field. Every mesh is checked for closure, winding, fans, positive volume and crossings.
- Spatial queries: Reviewed and applied. A first extraction visits the tiles of eight cells per axis that a support box touches. The density is zero elsewhere, so the empty lattice between distant supports costs nothing. If the boxes count as many tiles as the lattice, all tiles are visited. A tile and then a cell narrow the elements for everything inside them. [addMetaballBounds](../../../src/internal/metaball/addMetaballBounds.ts) rounds outward, so a skipped cell cannot hold the level.
- Coupling: Reviewed and applied. Cells depend on each other only through shared corners and crossings, and nothing is solved. Visits keep one order, so vertex numbers do not depend on which tiles were skipped.
- Numerical decisions: Reviewed and applied. A corner within 16 epsilons of the level counts as on it in every cell that shares it. A crossing nearer to a corner than the weld distance takes that corner's vertex, so no face collapses there. [orientMetaballFace](../../../src/internal/metaball/orientMetaballFace.ts) gives the winding, and a zero sign refuses the mesh. [certifyMetaballCell](../../../src/internal/metaball/certifyMetaballCell.ts) proves that a cell with equal corners holds no hidden sheet. After 256 bounds it reports the cell as open and never as proven.
- Approximation: Reviewed and applied. Every face lies in one cell, so the density bounds of the cell also bound the face. `maxDensityError` compares the caller's limit with the largest of these bounds, and an excess is reported. The bound is dimensionless and says nothing about metres, as the contract states.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#bounds density over whole faces and checks each tolerance on reuse`, `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#reports a hidden gap on each face diagonal and the cube diagonal` and `src/internal/metaball/extractMetaball.test.ts#reports a hidden gap in a closed hollow and beside the outer surface` check the bounds and the open cells. `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#an extraction that keeps nothing gives the mesh and the findings of one that does` compares both values of `retain`, also after an edit. The replay reads only the density of its reader after the extraction, so it misses nothing that `retain` would keep. No test compares the visited tiles of distant supports with the whole lattice. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

An extraction without limits keeps its tiles, findings and an own copy of the mesh with the reader. A later one takes them if the step, lattice and order of the elements agree. It visits only the tiles that an old or new box of a changed element touches. A stricter density tolerance alone visits no tile, because each tile keeps its bound.

The result equals a new extraction for these reasons. Outside the touched tiles every element that reaches a cell is unchanged and is summed in the same order. Shared crossings can exist only between tiles that touch, and there vertices are matched by their lattice edge. Every other tile introduces the same vertices as before, so its run is copied under new numbers. The caller owns the returned arrays, so this copy takes time in proportion to the surface.

[inspectMetaballPatch](../../../src/internal/metaball/inspectMetaballPatch.ts) repeats the weld, fan and crossing tests on the changed tiles and those that touch them. The farthest vertex and face join them, so the tolerances equal those of a whole inspection. Pairs farther away passed before under tolerances at least as wide. The whole inspection runs if the surface reaches farther than before, vertices touch, the weld distance nears the step or the local tests fail. It alone names a defect, so findings do not depend on the path. An extraction without a changed tile repeats no inspection.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#exposes explicit frontier without hidden symbols and reuses unchanged tiles across local edit and undo` and `src/internal/metaball/extractMetaball.test.ts#an edit inside one tile leaves its neighbours and their findings intact` compare edits and undos with new extractions, and the second names the visited tiles. `src/internal/metaball/extractMetaball.test.ts#edits beside retained tiles that share their vertices, and pieces that join, part, come and go, match a new extraction` runs a chain of edits across tile borders. No test counts matched vertices or inspected faces, or reaches each reason for a whole inspection. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.IPrepared.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.IPrepared.sample](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [sampleMetaball](../../../src/internal/metaball/sampleMetaball.ts), returns the density, its gradient and the outward unit normal at a point. A stationary point has no normal, and one on the surface is marked, because no normal is unique there. Recovery reads the gradient to [turn densities into distances](../../../../recovery/src/internal/metaball-fitting/readMetaballDistance.ts) while it fits a field. A caller without use for a gradient calls `density`.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#reports stationary centres, a symmetric saddle and an empty level set` checks the marks. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One walk gives density and gradient. Differences would take six more points. The normal costs one division of a vector.
- Shape construction: Reviewed, and it does not apply. The answer belongs to the point and needs no face.
- Spatial queries: Reviewed and applied. The walk is that of `density`, with the same outward boxes and order, so both return the same density.
- Coupling: Reviewed and applied. Value and derivative of an element share its scaled distance. The elements add independently.
- Numerical decisions: Reviewed and applied. A sum below the normal range, or one within the rounding of its terms, cannot tell a stationary point from a small slope. Only then does [recoverMetaballGradient](../../../src/internal/metaball/recoverMetaballGradient.ts) walk the supports again and add integers over one denominator. The direction is scaled before it is rounded, so it survives where the gradient rounds to zero. An exact zero leaves the normal null.
- Approximation: Reviewed, and none is used. The derivative is that of the cubic law. A gradient outside the guard keeps the rounding of its sum, for which no bound is returned.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#differentiates a blend across a hierarchy split in stable ID order` compares the gradient with the law. No test compares unequal opposing elements inside the guard with an exact sum. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every sample reads the prepared hierarchy, including the exact second walk, and builds nothing that it keeps. Each call returns its own gradient and normal, so a caller that writes to them changes no later answer. An edit prepares a new reader.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#metaball preparation captures one center per support and shares each hierarchy across probes` counts builds over many points and compares an edit and its undo with new readers. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryMetaball.ts#AutoMovieGeometryMetaball.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryMetaball.prepare](../../../src/geometry/surface/AutoMovieGeometryMetaball.ts), through [prepareMetaball](../../../src/internal/metaball/prepareMetaball.ts), copies the keyed centres, radii and strengths of one part and indexes their supports. The reader serves points and extraction alike. A caller may pass the reader before an edit, so that extraction can take its unchanged tiles. Recovery prepares one reader per fitted or replayed part.

Blank or repeated keys, sizes that are not positive and sums that overflow raise a RangeError. `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#refuses duplicate keys and invalid coefficients` and `src/geometry/surface/AutoMovieGeometryMetaball.test.ts#rejects overflow in the support, gradient and combined density bounds` check the refusals. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the copy and one hierarchy are made. Tiles, faces and normals wait for a query that needs them.
- Shape construction: Reviewed, and it does not apply. Preparation makes no shape.
- Spatial queries: Reviewed and applied. Support boxes are rounded outward, and an exact sum stays where it is, so a support that ends on a lattice plane does not reach the next tile. Keys break ties between equal centres, so the hierarchy does not depend on the order of the input.
- Coupling: Reviewed and applied. The elements are independent. One copy of the coefficients gives both the boxes and the law, so they cannot disagree.
- Numerical decisions: Reviewed and applied. The sums of all strengths and of the largest slopes are rounded upward and compared with the range of numbers. A field that passes cannot overflow at any point. A quotient of strength and radius below the normal range takes its factor of six first, so it does not vanish.
- Approximation: Reviewed, and none is used.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#a changing center getter cannot separate the kernel from its support box` checks the single copy. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds one hierarchy, and every query of the reader shares it. A reader for one point pays for an index that it hardly uses, so the operation suits callers with many points or an extraction, as in Recovery.

The reader keeps the record of its last extraction in the visible `frontier`, and another reader takes it only when the caller passes the first one. Nothing is kept on the model or between unrelated calls. A changed coefficient makes a new reader, and the old one still answers for its own.

`src/geometry/surface/AutoMovieGeometryMetaball.test.ts#metaball preparation captures one center per support and shares each hierarchy across probes` counts one build for each preparation and none for later points. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true
