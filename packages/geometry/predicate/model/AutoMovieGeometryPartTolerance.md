# src/model/AutoMovieGeometryPartTolerance.ts#AutoMovieGeometryPartTolerance.measureSpatialTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[measureSpatialTolerance](../../src/model/AutoMovieGeometryPartTolerance.ts) asks [measurePartSceneTolerance.ts](../../src/internal/part-model/measurePartSceneTolerance.ts) for local distance and angular limits. Compiled rest bodies and rig mechanisms contribute first. Only a missing positive extent triggers the space fallback. With none available the answer is null.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One traversal per distinct compiled model and rig suffices. A positive primary extent should read zero space sections. The operation reads existing supports, without a mesh build or mass aggregation.
- Shape construction: [restExtent.ts](../../src/internal/model-runtime/restExtent.ts) measures drawn parts. Unavailable extents fall through to physical shapes then local frames. Rig meshes visit referenced vertices only. A first-solid origin removes the common translation before adding support offsets. Cylinder support uses the norm of the two perpendicular axis components to avoid subtracting nearly equal squares. [preparePhysicalShapeBoundsFromFrame.ts](../../src/internal/physical-bounds/preparePhysicalShapeBoundsFromFrame.ts) accepts the already composed frame of other solids. Terrain supplies no local rigid span.
- Spatial queries: The reduction takes the largest local axis span per body and the smallest positive scale across inputs. No candidate can be pruned by world distance. Compare transformed extrema to direct vertices and independent cylinder support.
- Coupling: Linear travel constrains the visual scale. Linear latch margins contribute a quarter and angular margins a tenth. Channel tolerances cap the corresponding units. One open endpoint must not discard a finite margin at the other end.
- Numerical decisions: [AutoMovieGeometryTolerance.ts](../../src/math/algebra/AutoMovieGeometryTolerance.ts) supplies the distance policy and angular cap. Check the 0.4 m box and 0.02 m travel, which yield 0.002 m and 0.0001 m respectively, and the translated mesh at 0 and 1000 m. A failed extent must preserve the fallback order.
- Approximation: A conservative local scale is a tolerance input. It does not establish final consumer error. Verify the policy independently for small mechanisms, shared sections and rigs translated far from their local origin.

[measurePartSceneTolerance.test.ts](../../src/internal/part-model/measurePartSceneTolerance.test.ts#L8) exercises the public tolerance path and describes the shared-section controls. Three earlier cases passed on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Identity sets now include repeated rig records, compiled bodies and fallback route sections. For N references to D records require D local scans. The 16 and 32 occurrence cases specify one shared compiled and section read. For I triangle indices referencing V distinct vertices, require I ordinal reads and V rotations. An unused remote vertex must not change the result. Geometry still needs rig counts, caps at one-sided limits and fresh comparisons after edit and undo.

- satisfied: false
