# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.IUpright.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cut` on the reader from [prepareUpright and prepareAlong](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) takes a height above the lowest referenced vertex, a choice between the whole mesh and the selected owners, unit directions and a bridge length. It returns one static plane section in millimetres and names no body part.

It serves two uses. Recovery's `src/internal/photo-measure/comparePhotoSurface.ts` cuts any photographed subject at its marked rows, with a raw mesh or a reader that the caller supplies. Human's `src/internal/model/installModelSkin.ts` publishes the reader as the `bodySections` product, whose contract in Interface passes directions and a bridge through to the author of a production. The website hands that product to the Recovery comparison. The half-open side rule, the three-owner rule and the weld distance follow from the mesh, not from either caller. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#upright cuts use referenced height, all three owners and independent returned contours` uses a tetrahedron with a separate tab, and `#prepareAlong cuts across the second of its axes` in the same file uses a box lying along X.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A height outside (0, crown − floor] returns an empty section before any direction, face or index is read. Directions cost two reads each and only when requested. No face or mass is built.
- Shape construction: Applied. `outlineWithHeights` stores one point for each crossed edge and one directed segment for each crossed face. `chain` uses each segment once. No polygon is triangulated.
- Spatial queries: Applied. The first cut scans the faces. A second distinct cut builds the [interval index](../../../src/internal/mesh-section/prepareSectionTriangles.ts), which skips a subtree only by stored minima and maxima, so no rounding enters. Hits return in source order, which keeps the first of equal extremes.
- Coupling: Reviewed. Each crossing depends on one edge. Extremes, chains and gap closure read the stored crossings in one pass, and nothing is solved.
- Numerical decisions: Applied. Sides compare stored heights, so no exact predicate is needed. [wideSectionFraction](../../../src/internal/mesh-section/wideSectionFraction.ts) and [sectionCoordinate](../../../src/internal/mesh-section/sectionCoordinate.ts) cover differences beyond binary64.
- Approximation: Applied. The section follows the source edges. The [weld distance](../../../src/internal/mesh-topology/weldDistance.ts) comes from the endpoints of the crossed edges and the section centre, so a far vertex that no crossed edge uses cannot widen it.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#a section keeps detail finer than the weld of a far part that it does not cross` cuts a tube of a micrometre with and without a face a million kilometres away and expects the same section. A weld distance taken from the whole mesh would join all corners of the tube. `#a height outside the referenced span reads no direction and gives an empty section` in the same file counts the reads of a direction for heights below the floor, on it and above the crown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A reader keeps the last section of the whole mesh and the last one of its selection. It compares height, bridge and each direction component with `Object.is`, and returns a copy, so a caller's edits never reach the kept section. An identical request therefore slices nothing. Other heights share the captured coordinates and the index, which is built at most once per capture. The reader has no writable coordinates. An edited mesh needs a new capture.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#identical upright cuts compare directions without projecting the surface again` counts two reads for each of 8 and 16 directions on a repeat, more after an edit, and compares the undo with the first answer. The tetrahedron case empties a returned contour and reads the same section again.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.IUprightCapture.select

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`select` on the capture from [prepareUpright](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) takes a predicate over owner names and returns a reader of the same mesh whose selected sections admit only faces with three matching corners. Owner names are the mesh's own strings and Geometry gives none of them a meaning.

Recovery's `src/internal/photo-measure/comparePhotoSurface.ts` calls it once for each distinct region of a photo subject. Two public entries reach that code when their caller passes a raw mesh: `AutoMovieRecoveryHumanPhoto.compareSurface` with the trunk of a person, and `compareSubject` with whatever parts the subject declares, such as the cup in `packages/recovery/src/photo/measureSubject.test.ts`.

`packages/recovery/src/photo/measureSubject.test.ts#compareSubject reads a surface once for the sections of several regions` declares a subject with several regions. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#a selection reads the capture as a separate capture would, and no coordinate again` selects one, both or neither of two tubes that a face joins. The three-corner rule reads the owner table alone, whatever its names are.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A selection evaluates the predicate once per owner and writes one byte per vertex. It scales no coordinate and builds no face or mass. Without owner charts it does neither.
- Shape construction: Not applicable. The faces stay those of the capture.
- Spatial queries: Applied. Every selection reads the one triangle index of the capture, and the mask then drops faces whose corners do not all match.
- Coupling: Reviewed. The selection changes face admission alone. Floor, crown and frame belong to the whole mesh and stay the same.
- Numerical decisions: Not applicable. Owner ordinals are looked up and compared as given, without arithmetic.
- Approximation: Not applicable. Nothing is rounded or fitted.

The control is a separate capture with the same predicate. Both run the one function `view` over the same captured values, so equal masks give equal sections and findings. For r regions of V vertices the control converts 3rV coordinates and one capture converts 3V, which is less for every r above one.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#a selection reads the capture as a separate capture would, and no coordinate again` compares four selections with separate captures at two heights and requires them to read no source coordinate, where each control reads all of them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All selections share the coordinates, the heights, the bounds and one lazily built index. Each keeps its own mask and its own last sections, so one selection cannot return another's answer. The capture copies the owner names and ordinals, so later edits to the caller's mesh change no selection. An edited mesh needs a new capture, and the old one remains valid.

`comparePhotoSurface` makes one capture per request and one selection per distinct region, and drops both when it returns. A region that repeats finds its reader by its list of names. No cache outlives the request.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#a selection reads the capture as a separate capture would, and no coordinate again` interleaves four selections of one capture and returns to the first height. `packages/recovery/src/photo/measureSubject.test.ts#compareSubject reads a surface once for the sections of several regions` counts the reads of the caller.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.outline

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[outline](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) takes a millimetre mesh, a frame, stations in order and an axis, and returns one plane section for each station. It serves any indexed surface, open or closed.

Render's `src/internal/section-layers/cutSectionLayer.ts` cuts whatever surface the inspector shows, through `markSectionLayers.ts` and `readSectionLayers.ts` in the same directory. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#outline traces closed and open sections and flags what leaves its neighbours` cuts a cube and a single triangle by the same rule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An empty station list reads no coordinate, index or frame. Directions and jump comparisons cost nothing when omitted. No mesh or mass is built.
- Shape construction: Applied. The cube's middle section has eight crossings in one loop. An open triangle gives one open chain and says so.
- Spatial queries: Applied. One station scans the faces. More stations share one interval index with bounds selected from stored heights. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#work bounds G3 GM6 reuses half-open triangle spans and welds on shuffled cuts` compares each section with a cut of its single face.
- Coupling: Applied. Stations are independent until a jump limit is given. Then each inner station is compared with the [midpoint](../../../src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts) of its neighbours.
- Numerical decisions: Applied. Side tests compare stored heights. The cases with opposite heights of 2^1023 expect exact crossing points and the winding of the face.
- Approximation: Applied. The weld distance belongs to each section and follows its crossed edges and centre. A bridged gap is reported with its length.

Two cases in `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts` hold the weld between its limits. `#a section keeps detail finer than the weld of a far part that it does not cross` fails when the weld grows with parts that the section does not touch. `#a section joins ends that only the subtraction of a distant origin parts` puts the origin at 2^30 mm and fails when the weld ignores the rounding of that subtraction. Both compare the area with that of the plan from which the walls rise.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call projects each vertex once and builds at most one index for all its stations. One station builds none, because a single scan costs less than sorting. Nothing is kept after the call, so an edited mesh or frame is read afresh. Render asks for one station of one surface at a time and has no second station to share.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#prepareOutline skips index build on single cut, handles extreme scale 1e160 and keeps edit/undo parity` counts the index reads of the reader behind this call and compares an edit and its undo with a fresh `outline`.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareAlong

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareAlong](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) captures a metre mesh for sections across the second of three orthonormal axes. The rule holds for a wheel, a lying figure or a leaning post.

`prepareUpright` calls it with the three coordinate axes, so the captures of Recovery's `src/internal/photo-measure/comparePhotoSurface.ts` and of Human's `src/internal/model/installModelSkin.ts` both come from it. The axes are ordinary input, and the only branch on them skips two products with zero without changing a height.

Two unrelated inputs in `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts` show the rule away from Y: `#prepareAlong cuts across the second of its axes` for a box lying along X and `#prepareAlong cuts a leaning box across its own length` for a box that leans.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One pass scales 3V coordinates and projects V heights while each vertex is loaded. The owner predicate runs only with both owner tables present. No mass is built.
- Shape construction: Applied. The faces are copied by index and none is made.
- Spatial queries: Applied. Floor and crown read the indexed corners once. The interval index waits for a second distinct cut.
- Coupling: Reviewed. The projection needs the scaled coordinates and nothing else. No system is solved.
- Numerical decisions: Applied. An upward axis passes a nonzero Y through unchanged. Any other axis takes the full dot product. Extremes are selected from the stored heights.
- Approximation: Reviewed. Heights carry the rounding of one dot product and are otherwise those of the given vertices.

The control is the box itself, whose floor, crown, section area and reaches are known in its own frame. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#prepareAlong cuts across the second of its axes` checks them along X. `#prepareAlong cuts a leaning box across its own length` in the same file leans the frame by the angle of a 3-4-5 triangle, where every product rounds, and allows only the roundings of the projection at three heights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The capture owns its scaled coordinates, heights, indices, axes, owner names and owner ordinals. It converts them once, and every later section and selection reads them. The index is built at most once. Editing the caller's mesh or axes changes nothing in the capture, so an edit needs a new one.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#work bounds G3 GM6 keeps source order in ties and isolates prepared frame axes` edits the caller's axes after preparation and compares repeated and reordered cuts with an upright reader.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareOutline

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareOutline](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) fixes a millimetre mesh, a frame and an axis and returns a function for several station lists.

`outline` calls it for every request that has a station, so the sections that Render's `src/internal/section-layers/cutSectionLayer.ts` draws of any inspected surface come from it. The function serves a surface that is cut again, at other stations or with other directions, in the same frame.

The mesh, frame and axis are the whole input, and no rule depends on what the surface shows. The cases of `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts` cut a tube, a wall seen from a distant origin and shuffled single faces with it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation reads 3V coordinates and stores V heights. An empty station list returns before anything else is read.
- Shape construction: Applied. Each crossed edge has one point under one key. Keys are packed only while the square of the vertex count is a safe integer.
- Spatial queries: Applied. For n faces, one station reads 3n indices. A second reads 3n more for the index and then 3 for each hit. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#work bounds G3 GM6 reuses half-open triangle spans and welds on shuffled cuts` allows 12n reads where repeated scans need 3n².
- Coupling: Reviewed. All heights share one normal and origin. Each request brings its own directions, bridge and jump limit.
- Numerical decisions: Applied. Sides compare stored heights without an exact predicate.
- Approximation: Applied. The weld distance follows each section's crossed edges and centre.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#a section keeps detail finer than the weld of a far part that it does not cross` asks this reader for one and for two stations, so both the scan and the index meet the far face. `#a section joins ends that only the subtraction of a distant origin parts` in the same file asks it with an origin at 2^30 mm. The areas are known from the plans.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function borrows the mesh and frame, which its contract fixes, and keeps one height buffer and at most one index. The first single station scans without an index. The second station builds it, and later stations reuse it. Other directions, bridges and jump limits never rebuild. A changed mesh, frame or axis needs a new preparation.

`src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#prepareOutline skips index build on single cut, handles extreme scale 1e160 and keeps edit/undo parity` counts 3n, 3n + 3 and 3 index reads for three requests and compares an edit and its undo with fresh sections.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareUpright

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareUpright](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) captures a Y-up metre mesh with optional owner charts and returns its floor, its crown and a reader of horizontal sections.

Recovery's `src/internal/photo-measure/comparePhotoSurface.ts` captures the raw mesh of any photographed subject that a user of its public comparisons supplies. Human's `src/internal/model/installModelSkin.ts` captures the neutral skin surface and names the wearer's owners in its own predicate. Floor and crown count referenced vertices only, for either caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Each of 3V coordinates is read and scaled once. A mesh without owner charts evaluates no predicate. No face or mass is built.
- Shape construction: Applied. The faces are the caller's, copied by index.
- Spatial queries: Applied. Floor and crown read each indexed corner once. The index for sections waits for a second distinct cut and serves every selection.
- Coupling: Reviewed. The frame is fixed. Only the floor shifts the heights.
- Numerical decisions: Applied. A nonzero Y becomes the height without a dot product, which equals the full product because the other two terms are zero. A zero Y takes the product to keep its sign.
- Approximation: Applied. Heights differ from the source by the millimetre conversion and the subtraction of the floor, one rounding each.

The control is a separate `outline` of the scaled mesh. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#upright cuts use referenced height, all three owners and independent returned contours` compares both selections with it, including a stray vertex at Y = 99 that must not raise the crown. For q sections, q outlines project qV vertices and one capture projects V. The weld rule of a section is judged under `IUpright.cut`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One capture serves all sections and all owner selections of a mesh. Recovery formerly captured the mesh again for each further region of a subject. `comparePhotoSurface` now captures it once and calls `select` for each region, and it reads sections without a region from the capture itself. Human captures the surface once per `bodySections` request, and Recovery accepts such a reader without a second capture.

The capture copies its inputs, so later edits need a new one. The tetrahedron case above clears the caller's arrays after the capture and still expects the original sections. Colour and mass are not inputs and rebuild nothing.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.projectParallelSections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[projectParallelSections](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) takes triangle or quad faces and ascending planes across one coordinate axis. It returns the merged intervals that each section covers on the two other axes.

Recovery's `scripts/trainPhotoFit.ts` uses it through `scripts/photo-training/measureMpfb.ts` to read the silhouettes of a quad body mesh at many heights. A test in Archetypes reads the midline of clinical equipment with it. The operation knows neither. It cuts quads along the diagonal 0–2 for all.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The caller needs intervals, so no loop, face or mass is built. An empty list of planes loads no coordinate.
- Shape construction: Applied. Each crossed face gives one interval on each axis, and overlapping intervals are merged after one sort.
- Spatial queries: Applied. [projectParallelSections](../../../src/internal/mesh-building/projectParallelSections.ts) finds each vertex between two planes once by binary search. A face visits only the planes between its lowest and highest corner.
- Coupling: Applied. Both axes share the fraction along the crossed edge. Their intervals merge separately.
- Numerical decisions: Applied. Plane sides compare coordinates directly. Each edge is evaluated upward, so two faces that share it meet at the same number. Differences beyond binary64 use scaled fractions.
- Approximation: Reviewed. The faces are the target and nothing is fitted.

The control is `outline` on the same faces. `src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts#projectParallelSections matches outline across axes, splits quads on 0-2, bounds work on N and 2N cuts and refuses invalid inputs` allows 20n coordinate reads for n = 32 and 64 faces and planes, requires separate outlines to exceed that bound and compares every interval. `src/internal/mesh-building/projectParallelSections.test.ts#meets bit for bit along a shared edge` covers the shared edge.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One table of vertex positions between the planes serves both axes and all faces of a call. Nothing is kept afterwards, so an edited mesh, axis or list of planes is read afresh and an undo repeats the first calculation. The training script passes all heights of one body in one call, so no preparation is repeated for that body.

- satisfied: true
