# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A region, a node and a publication give the boundary that the region may read. This joins the parts of a model along a shared curve, which is model assembly. [bindCurveParentBoundary](../../../src/internal/curve/bindCurveParentBoundary.ts) hands the boundary only to the declared consumer and only from the context that published it.

The rule reads the declared edge and no shape, so any two regions on any two nodes can share a boundary. [The assembly](../../../src/internal/curve/engineCurveAssembly64/generate.ts) binds every incoming boundary of a region with it. A program that orders its regions itself calls it with the publication that it kept, as the public cases do.

[Line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) binds between a parent and its child and refuses a wrong consumer. [Line 327](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L327) binds across a chain of sixteen nodes and refuses publications of equal contexts. [Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) binds between two branches and to a separate root. The [internal binding cases](../../../src/internal/curve/bindCurveParentBoundary.test.ts) refuse a wrong consumer, a boundary that nobody published and a publication that only equals the genuine one. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#bounds deep-chain orthogonality, avoids redundant clones on publish/bind, and preserves edit/undo parity`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A binding reads one edge and one publication and returns the existing boundary. No control is copied or checked again. No mesh or mass is requested or built.
- Shape construction: Not applicable. The boundary already exists, and no point of it is evaluated.
- Spatial queries: Not applicable. The edge is found by its id.
- Coupling: Applied. Only the two regions of the declared edge take part. The rest of the hierarchy is not read.
- Numerical decisions: Not applicable. Names and the identity of the publication decide. Two boundaries with equal numbers from different contexts are told apart, which a comparison of coordinates could not do.
- Approximation: None is made. The published object itself is returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every consumer shares the one frozen copy that the publication made, where a copy per consumer would repeat it. The admission of the boundary is not repeated, because the identity of the publication already proves it. Another context refuses the publication, so an edited hierarchy cannot use a boundary of the old one.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A node and a vector in its frame give the vector in the world. Placing parts in one space is model assembly over a hierarchy at rest, so no motion is compiled here. [readCurveParentDirection](../../../src/internal/curve/readCurveParentDirection.ts) keeps the unit of the vector and ignores the translation.

An axis and the derivative of a curve are carried alike. The hierarchy may have any depth, number of branches and number of roots, and its nodes are found by name without a meaning. The only refusals are an unknown node and a result outside binary64.

[Line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) covers two nodes at three scales. [Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) states the results on two branches and a second root by hand. [Line 248](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L248) holds a vector whose partial sums would overflow and one whose result does. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#keeps representable transforms whose partial sums overflow and refuses results that overflow`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One lookup and one product of the resolved rotation with the vector are formed. The translation is not read. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one vector.
- Spatial queries: Not applicable. The frame is found by the name of its node.
- Coupling: Applied. The rotations of all ancestors were combined during construction, so a read at depth d takes one product where a walk to the root takes d.
- Numerical decisions: Applied. Construction admits a rotation whose rows are orthonormal within 64 binary64 epsilons and whose determinant is positive. A vector near the binary64 limit is summed at an eighth of its size, so only a result outside binary64 throws.
- Approximation: None is made in real arithmetic. For u = 2^-53 the product adds at most about 3u of the summed magnitudes per component. Combining d rotations adds at most about 9du to the rotation in norm.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The context resolves each frame once when it is constructed, and every read uses it. Nothing is kept per vector, since the next one is unrelated. An edited hierarchy needs a new context, and the old one keeps its frames.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A node gives its resolved rotation and translation with its own name and that of its parent. The world frame of a part is a static record of model assembly. [readCurveParentFrame](../../../src/internal/curve/readCurveParentFrame.ts) returns a copy that the caller may change.

The point and direction operations answer one vector at a time. This one answers a request for the transform itself in one read. A root and a node at any depth give the same kind of record.

[Line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) reads the names of a root. [Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) states the positions and parents of two roots and two branches by hand. [Line 327](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L327) changes a returned frame at the end of a chain. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#bounds deep-chain orthogonality, avoids redundant clones on publish/bind, and preserves edit/undo parity`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One lookup and twelve copied numbers give the frame. No mesh or mass is requested or built.
- Shape construction: Not applicable. No curve is read.
- Spatial queries: Not applicable. The frame is found by the name of its node.
- Coupling: Applied. The ancestors were combined during construction and are not visited.
- Numerical decisions: Not applicable. Numbers are copied and not compared.
- Approximation: None is made by the read. The composed translation is within about 4u of the magnitudes that each composition sums, for u = 2^-53, and the rotation within the bound of its compositions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every read copies the one resolved frame. The copy is needed because the caller may change it, and it costs less than any composition. A changed copy does not reach the context or another reader. An edited hierarchy needs a new context.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inverseDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A node and a vector in the world give the vector in the frame of the node. A region needs this to state a direction from elsewhere in its own chart, and it belongs to the same model assembly as the forward transform. [readInverseCurveParentDirection](../../../src/internal/curve/readInverseCurveParentDirection.ts) applies the transposed rotation.

It holds for every proper rotation, which construction checks, and for a node at any depth. The vector may be an axis or a derivative in any unit. A subclass may replace the operation, and the inverse of a point then uses the replacement.

[Line 13](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L13) reads a quarter turn and negative zeros, and [line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) returns from the world at three scales. [Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) returns to two branches and a second root. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#Share curve parent lookups and avoid redundant axis checks`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One lookup and one product with the columns of the resolved rotation are formed. No inverse matrix is solved or stored. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one vector.
- Spatial queries: Not applicable. The frame is found by the name of its node.
- Coupling: Applied. The combined rotation is used directly, so no ancestor is inverted on its own.
- Numerical decisions: Applied. The transpose is the inverse because construction admits proper rotations only. A vector near the binary64 limit is summed at an eighth of its size, so only a result outside binary64 throws.
- Approximation: Applied. The transpose stands for the inverse. The admitted deviation of 64 epsilons per frame and the rounding of d compositions make it differ from the true inverse by at most about 400du relative to the vector, for u = 2^-53. A rotation that is exact to rounding leaves about 9du.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both directions of a transform use the same resolved rotation, so nothing separate is prepared or invalidated for the inverse. Nothing is kept per vector. An edited hierarchy needs a new context.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inversePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A node and a point in the world give the point in the frame of the node. A region needs this to continue a curve that another region placed, so it belongs to model assembly. [readInverseCurveParentPoint](../../../src/internal/curve/readInverseCurveParentPoint.ts) serves the class itself, and [transformInverseCurveParentPoint](../../../src/internal/curve/transformInverseCurveParentPoint.ts) a subclass that replaces the inverse direction.

Both read the resolved frame alone and hold for a node at any depth, on any branch and under any root. The refusals follow from an unknown name and from binary64, and no distance is tuned.

[Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) returns to two branches and a second root. [Line 13](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L13) covers both routes, and [line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) returns from the world at three scales. [Line 248](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L248) keeps a difference beyond binary64 whose result is representable, and refuses it where the inverse direction is replaced. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#keeps representable transforms whose partial sums overflow and refuses results that overflow`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#Share curve parent lookups and avoid redundant axis checks`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One lookup, one difference and one product with the columns of the rotation are formed. Reading the frame and then the inverse direction would look it up twice and copy it. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one point.
- Spatial queries: Not applicable. The frame is found by the name of its node.
- Coupling: Applied. The translation is removed before the rotation, in the reverse order of the forward transform.
- Numerical decisions: Applied. Numbers near the binary64 limit are subtracted and summed at an eighth of their size, so only a result outside binary64 throws. A replaced inverse direction need not be linear. Its operand is not scaled, and a difference outside binary64 throws there.
- Approximation: Applied. The transpose stands for the inverse, within about 400du relative to the difference for d compositions and u = 2^-53. The difference itself rounds by at most u of its size. The rounding of the composed translation carries over in full, so a small feature far from the origin keeps the accuracy of its distance and not of its size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rotation and the translation come from the same resolved frame, so they cannot belong to different states of the hierarchy. Nothing is kept per point. An edited hierarchy needs a new context, and the old one keeps its answers.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.point

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A node and a point in its frame give the point in the world. This places the curves of a part in the space that all parts share, which is model assembly at rest. [transformCurveParentFramePoint](../../../src/internal/curve/transformCurveParentFramePoint.ts) applies the law of [carryCurvePoint](../../../src/internal/curve/carryCurvePoint.ts), with which the hierarchy itself is resolved.

Any point and any hierarchy whose parents come first are admitted. A node is found by name, and the name decides nothing else. The refusals follow from an unknown node and from binary64.

[Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) states the results on two branches and a second root by hand. [Line 13](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L13) reads a quarter turn with a translation, and [line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) two nodes at three scales and an unknown node. [Line 248](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L248) keeps a point whose partial sums overflow. It expects a refusal where the rotation alone leaves binary64 and where only the translation does. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#keeps representable transforms whose partial sums overflow and refuses results that overflow`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#Share curve parent lookups and avoid redundant axis checks`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One lookup, nine products and nine sums give the point. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is one point.
- Spatial queries: Not applicable. The frame is found by the name of its node.
- Coupling: Applied. The ancestors were combined during construction, so q points at depth d take q products where a walk to the root takes qd.
- Numerical decisions: Applied. Numbers near the binary64 limit are summed at an eighth of their size, so only a result outside binary64 throws. Construction refuses a resolved translation outside binary64.
- Approximation: None is made in real arithmetic. For u = 2^-53 a coordinate is within about 4u of the summed magnitudes of the point plus u of the translation. The rounding of d compositions adds at most about 9du to the rotation in norm, and to the translation the same relative to the way from the root.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The context resolves each frame once when it is constructed, and every point of every region uses it. Nothing is kept per point. An edited hierarchy needs a new context, and restored frames give the same bits again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.publish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A region, a node and a boundary give a publication that the consumers of the boundary can bind. Sharing one curve between parts is model assembly. [publishCurveParentBoundary](../../../src/internal/curve/publishCurveParentBoundary.ts) accepts it once, only from the declared owner, and keeps a frozen copy.

The boundary is any closed cubic section with its derivative along a chosen axis. The checks concern that form and the declared edge, never what the section belongs to. [The assembly](../../../src/internal/curve/engineCurveAssembly64/generate.ts) publishes every boundary of a finished region with it, and a program that orders its regions itself calls it directly, as the public cases do.

[Line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) covers a publication at three scales and its repetition. [Line 327](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L327) counts the copies. [Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) publishes from both branches of a hierarchy with two roots. The [internal publication cases](../../../src/internal/curve/publishCurveParentBoundary.test.ts) check that a refused boundary leaves its id free. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#bounds deep-chain orthogonality, avoids redundant clones on publish/bind, and preserves edit/undo parity`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The boundary is checked and copied once. A wrong owner or a repeated publication is refused before the copy. No mesh or mass is requested or built.
- Shape construction: Applied. The section and its derivatives stay controls, and [freezeCurveBoundary](../../../src/internal/curve/freezeCurveBoundary.ts) samples none of them.
- Spatial queries: Not applicable. The edge is found by the id of the boundary.
- Coupling: Applied. The section needs one derivative span for each of its spans. The publication is recorded only after the copy succeeded, so a refused one does not take its id.
- Numerical decisions: Applied. [assertCurveBoundary64](../../../src/internal/curve/engineCurve/assertCurveBoundary64.ts) requires a closed section whose phase widths sum to one turn. That sum decides alone, without a second one for the last joint.
- Approximation: None is made. The copy holds the given numbers bit for bit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The one copy serves every consumer of the boundary. It is needed because the owner may still change its own arrays, and it is frozen because the consumers share it. The context keeps at most one publication per declared edge. An edited boundary needs a new context, since a second publication under the same id is refused.

- satisfied: true
