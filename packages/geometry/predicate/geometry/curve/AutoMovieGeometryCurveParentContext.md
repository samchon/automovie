# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[bindCurveParentBoundary](../../../src/internal/curve/bindCurveParentBoundary.ts) serves the incoming edge loop of [generate](../../../src/internal/curve/engineCurveAssembly64/generate.ts). It resolves a boundary ID in this context and checks the consumer region and bone, the owner's identifiers, section name, revision and token identity. An equal revision from a second assembly cannot authorize its publication. A mismatch throws before the consumer factory runs. The same rules apply between two regions on one frame and between distinct branches.

[AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) previously passed selected cases on an earlier working tree. Geometry needs current results for both the context and assembly routes.

See also [invalid frame and publication cases](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L248).

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#rejects NaN frames/points, bounds deep-chain orthogonality, avoids redundant clones on publish/bind, and preserves edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A successful bind performs one edge lookup and one publication lookup. It returns the existing boundary. There are zero control copies, shape builds and mass sums. Publication supplies the positive one-copy control.
- Shape construction: The frozen section and longitudinal field pass through by identity. There is no tessellation or new face to compare. Read both arrays after mutating the source to distinguish forwarding a snapshot from forwarding a live input.
- Spatial queries: Region and bone names identify a directed edge. No geometric search or witness is involved. An undeclared ID fails before the publication lookup.
- Coupling: Only the incoming declared edge connects the factories. Keep authentication at the consumer because the caller can supply a token from another context. No numerical solve applies.
- Numerical decisions: Object identity and string equality decide acceptance. There are zero geometric sign tests. Compare a copied operator, the original and a token from an equivalent graph.
- Approximation: Returning the same frozen object preserves every coefficient. No tolerance permits an altered section identity. The two-bind case records no additional clone. Geometry still needs the ordered refusal and call-count controls in the current suite.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[publishCurveParentBoundary](../../../src/internal/curve/publishCurveParentBoundary.ts) stores one token under the admitted ID. For q successful bindings the snapshot count stays one instead of 1 + q with per-consumer cloning. The public case compares a second context, a changed context and the original after a source edit. Undo requires a new publication for the new context. No cross-context store or spatial preparation participates. Geometry must compare restored values and rejection order with fresh assembly on this revision.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[readCurveParentDirection](../../../src/internal/curve/readCurveParentDirection.ts) gives a regional factory the world direction or derivative of a local vector. The unit stays with the vector. A translated root and a descendant with a rotated parent use the same row product. Translation cannot move a direction. A missing bone throws before any vector access. [AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) records a quarter turn and three scales. Geometry must rerun the consumers after the change to parent lookup.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One successful probe reads one resolved frame and three vector components. It touches no translation, shape, mass or homogeneous matrix. A point query is the positive translation control.
- Shape construction: The output is a vector. No curve control net, face or transformed mesh is requested. A unit axis and a derivative of nonunit length must retain their respective lengths within rotation roundoff.
- Spatial queries: Exact bone names select the transform. Tree pruning and contact witnesses are inapplicable. Unknown names follow the same failure path at all depths.
- Coupling: [prepareCurveParentContext](../../../src/internal/curve/prepareCurveParentContext.ts) composes each child once. At depth d, q probes perform q row products rather than qd local rotations. The direct control must also include the preparation cost for the same hierarchy.
- Numerical decisions: Six unordered row products check the local Gram matrix against 64 binary64 epsilons. A positive determinant excludes reflection. Probes perform nine scalar multiplications and six additions without a new sign decision. Compare against independent axis images and reject reflected bases.
- Approximation: No interpolation applies. The public quarter-turn and round-trip cases cover scales 0.01, 1 and 100 and a 16-frame chain. Their component bounds do not prove angular error for arbitrary depth. Geometry must compare all three axes with independent composition, including twist.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One [assembly](../../../src/internal/curve/engineCurveAssembly64/generate.ts) prepares one frame map. The previous constructor tested parent membership and fetched the same parent again. One lookup per nonroot suffices to establish both availability and the world frame. A translation edit leaves the direction law unchanged. Editing an ancestor rotation changes descendant directions. The historical four-transform case counts 4q lookups for q = 1, 8 and 16. It passed selected cases on an earlier working tree. Geometry still needs preparation counts and fresh edit and undo comparisons. The map belongs only to this context.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[readCurveParentFrame](../../../src/internal/curve/readCurveParentFrame.ts) exposes the resolved world rotation and translation in millimetres while keeping the requested node's original parent key. The caller may modify the returned record. A root has a null parent and a descendant retains its immediate parent after composition. [AutoMovieGeometryCurveParentContext.test.ts, line 13](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L13) checks both the returned transform and isolation. Geometry needs current detached-copy results.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#Share curve parent lookups and avoid redundant axis checks`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One map read supplies the bone, parent, three rotation rows and translation. Copy just these fields. The previous general structured clone traversed the whole record. No shape or mass work is demanded.
- Shape construction: Frame inspection neither transforms a mesh nor samples a curve. The caller receives twelve numeric components and the original two keys.
- Spatial queries: There are no candidate nodes or surfaces. Querying an absent name throws before allocating the result.
- Coupling: Composition is complete before the first read. At depth d, q reads require q frame lookups and zero recompositions. A parent walk requires qd frame reads for the same end node.
- Numerical decisions: Copying rows makes no numerical decision. Compare every component including negative zero and mutate a row and the translation independently to detect aliasing.
- Approximation: A detached copy adds zero rounding. Compare the record with the resolved frame before mutation and again after editing the returned object. Geometry still needs the current copy and allocation counts against the general clone control.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[Preparation](../../../src/internal/curve/prepareCurveParentContext.ts) stores each world frame once in the context. A read returns a fresh object, one rotation array, three rows and one translation. No previously returned array can corrupt a subsequent probe. Source edits require constructing the edited hierarchy. The historical 16-node case recorded eight lookups for eight reads, caller mutations and restored values on an earlier working tree. Geometry must compare the explicit tuple copies and edit and undo outcomes with an independent fresh calculation.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inverseDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[readInverseCurveParentDirection](../../../src/internal/curve/readInverseCurveParentDirection.ts) maps world vectors into the requested local frame. It uses the transpose of the admitted rotation. A world-space derivative and a unit direction both omit translation. A missing name throws. [AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) includes the inverse quarter turn with expected vector `[4,-3,5]`. Geometry still needs results after changing frame preparation.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: In direction mode the helper reads three components and one frame. It evaluates no translation, mesh or mass. Its point mode is the control requiring three subtractions.
- Shape construction: Only one vector changes basis. There are no fitted controls or generated triangles. Preserve nonunit derivative magnitude under a rigid frame.
- Spatial queries: A map supplies the requested rotation without a spatial index. Orientation and distance searches do not enter frame lookup.
- Coupling: Three column dot products use the resolved matrix directly. No transposed buffer, inverse solve or repeated ancestor composition is required. Compare the three basis images with an independent inverse rotation.
- Numerical decisions: [Preparation](../../../src/internal/curve/prepareCurveParentContext.ts) admits proper local rotations. The inverse probe performs zero new determinant checks. Negative zero in all three components is observable in the identity case. Compare signs with `Object.is`.
- Approximation: The transpose inherits accumulated orthogonality error. The recorded 16-frame round trip allows 1e-12 per component. The inverse and forward transforms share coefficients, so agreement alone cannot prove the rotation. Geometry must also compare against independent local axes and twist.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The default [inversePoint](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.ts) shares this helper and requests translation in the same lookup. A custom inverse remains independently dispatched. The context owns the world rows. For q direction probes it reuses them q times without new preparation. The public four-transform case records 4q frame reads and 12q component reads and a restored inverse after root edits. Selected cases passed on an earlier working tree. Geometry must still compare fresh preparation and undo after the parent lookup change.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inversePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryCurveParentContext](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.ts) removes the node's world translation in millimetres and converts the displacement to its local chart. The default path calls [readInverseCurveParentDirection](../../../src/internal/curve/readInverseCurveParentDirection.ts) in point mode. [transformInverseCurveParentPoint](../../../src/internal/curve/transformInverseCurveParentPoint.ts) passes the displacement to an overridden inverse direction exactly once. Unknown bones fail before the callback. This supports both a rigid frame and an authored axis permutation.

[AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) exercises both routes. Geometry must compare current callback order and point accuracy after the constructor change.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One default probe uses one frame lookup, three subtractions and one transpose product. A separate public frame copy followed by inverse direction needs two lookups and a frame copy. No geometry or mass aggregate is required.
- Shape construction: A world point yields a local point without modifying the source hierarchy, curve or triangles. Compare the coordinates of the world origin of the frame with the local origin.
- Spatial queries: A node key determines the unique chart. No nearest-point search or surface witness participates.
- Coupling: Translation precedes the inverse rotation. The override receives the translated vector and the original bone name. The public permutation case expects [3,4,2] on all 16 probes and one callback each. It cannot be replaced by the built-in matrix product.
- Numerical decisions: The default path reuses the admitted basis with zero new sign predicates. Check the identity case with three negative zeros and the missing-bone error before dispatch.
- Approximation: The 16-node test admits 1e-10 component error on the round trip. A direct world-to-local control must also bound the final displacement relative to the local feature extent after cancellation. Geometry lacks that current comparison and a same-revision consumer run.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The resolved rotation and translation come from the same context entry. The built-in path creates no intermediate displacement array. The custom path passes one independent tuple per call and retains no callback result. Repeating q calls requires q default lookups or q override calls plus the override's own work. The public selected cases passed on an earlier working tree. Geometry must compare root edits and undo with freshly resolved points and check that the prior context still answers independently.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.point

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[transformCurveParentFramePoint](../../../src/internal/curve/transformCurveParentFramePoint.ts) maps a local millimetre point to world millimetres using its resolved bone frame. A translated root and a rotated child use the same affine law. The public [AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) case maps `[3,4,5]` to `[-3,5,8]`. Unknown bones throw. Geometry must rerun the original and edited hierarchy cases after preparation changes.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A probe reads one frame and three point coordinates. Nine products and nine additions yield all three output coordinates. No separate matrix table, curve preparation, shape build or mass sum is required.
- Shape construction: The point is an input to a regional construction callback. This operation emits no surface. Check the origin, the three unit offsets and an arbitrary point to distinguish rotation from translation.
- Spatial queries: The bone ID fixes one affine map. No candidate search or surface projection is applied.
- Coupling: [prepareCurveParentContext](../../../src/internal/curve/prepareCurveParentContext.ts) carries the parent's rotation and translation into each child. A read applies the composed rows once. A direct chain of depth d would transform a point d times. Include preparation in the comparison.
- Numerical decisions: The implementation checks the three arithmetic results before returning. A nonfinite result throws. The public case includes a rejected input. There is no geometric sign predicate at probe time.
- Approximation: The public round trip covers scales 0.01, 1 and 100 with a 1e-11 times scale component bound. The 16-node case allows 1e-10. Neither establishes the final world displacement for all inputs. Geometry must compare to independently composed coordinates in a common local frame.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The [assembly factory](../../../src/internal/curve/engineCurveAssembly64/generate.ts) receives one context for all control points. For q probes the default path reads q resolved entries and creates q independent outputs. It walks no parent links after preparation. A root translation changes the world point while leaving the original context intact. Restoring the root recovers the original value in the selected cases recorded on an earlier working tree. Geometry still needs current parent lookup counts, fresh answers and failure order across edits.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.publish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[generate](../../../src/internal/curve/engineCurveAssembly64/generate.ts) passes each generated boundary to [publishCurveParentBoundary](../../../src/internal/curve/publishCurveParentBoundary.ts) with the factory's region and declared bone. Geometry admits a closed cubic section and matching longitudinal field, checks the directed owner and rejects duplicate publication. The frozen token carries the edge, revision and copied field. Neither related bones nor a shared frame allow another region to publish the same ID. The public context suite recorded 25 selected passes on an earlier working tree. Geometry needs current publication and assembly results.

See also [invalid frame and publication cases](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L248).

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#rejects NaN frames/points, bounds deep-chain orthogonality, avoids redundant clones on publish/bind, and preserves edit/undo parity`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [assertCurveBoundary64](../../../src/internal/curve/engineCurve/assertCurveBoundary64.ts) establishes section identity before the owner check. Repeating that comparison added another section name read. Wrong owners and duplicates require zero clones. One admitted field requires one clone. Neither admission nor publication generates a mesh or mass.
- Shape construction: [freezeCurveBoundary](../../../src/internal/curve/freezeCurveBoundary.ts) freezes the control tuples, derivative spans, phase widths, axis and enclosing records. It never samples the curve. Compare all copied coefficients before and after a source mutation.
- Spatial queries: The boundary ID addresses one routing declaration. No proximity query can replace this check. Verify a missing declaration and a valid owner on a different edge.
- Coupling: Validate the curve before checking the declared owner and uniqueness. Publish only after freezing succeeds. A rejected input must not reserve an ID or permit a downstream binding.
- Numerical decisions: The curve owner requires advancing widths, a total of one turn and the corresponding number of derivative spans. Publication adds identity decisions only. No geometric sign predicate or solver applies.
- Approximation: The snapshot preserves the given coefficients, including signed zeros. It does not fit or resample them. The public test records a changed control of 123 affecting a fresh publication alone. Geometry still needs the current identity-read count and independent checks of the rejection order.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The publication map is bounded by the declared edges. For one valid field, a rejected duplicate and two binds, the public [AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) case counts one clone in total. A per-binding control would make three. Editing a source control cannot update the frozen token. Recreate the context for changed boundaries and compare an undo with a fresh original. The selected cases passed on an earlier working tree. Geometry must still establish the current clone count and consumer behavior. No publication escapes into a global store.

- satisfied: false
