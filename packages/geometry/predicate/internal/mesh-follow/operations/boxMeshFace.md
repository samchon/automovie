# src/internal/mesh-follow/operations/boxMeshFace.ts#boxMeshFace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/skinning/mesh-follow/box.ts` publishes `boxMeshFace` as `AutoMovieGeometryMeshFollow.box.face`. The function forwards its three arguments unchanged to `boundMeshFace` in `src/internal/mesh-follow/operations/boundMeshFace.ts`. The caller supplies the index table, current positions and face ordinal. Physics's `src/internal/garment-carry/prepareGarmentTouch.ts` passes each existing leaf entry's ordinal through its `hierarchy` callback. The same indexed reads serve any sheet, regardless of winding, material or pose. Physics decides how the cloth responds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. `boundMeshFace` returns the ordinal, bounds and centre for one face. It performs no normal, mass or hierarchy calculation.
- Shape construction: Applied. Three index reads locate the corners. Nine coordinate reads supply both extrema on all three axes. Loading each component again for the opposite extremum would require eighteen reads and yield the same bounds on fixed inputs.
- Spatial queries: Applied. Each coordinate on the planar triangle is a convex combination of its three endpoint values. Selecting the smallest and largest stored components encloses that coordinate exactly, including on collapsed edges. This operation visits one face and no tree nodes.
- Coupling: Inapplicable. Each axis uses only the three components on that axis. No neighbouring face or unknown displacement enters the calculation.
- Numerical decisions: Applied. Twelve comparisons select the six endpoints directly. No determinant or exact sign fallback is needed. The three calls to `src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts` add before halving to preserve equal minimum subnormals. If the sum overflows, both finite operands are large enough to halve exactly. Rounding the centre cannot change either bound.
- Approximation: Inapplicable. The requested geometry is the indexed triangle itself. No fitted or interpolated surface replaces it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`boxMeshFace` requests one entry and retains no state. The bulk builder `src/internal/mesh-follow/operations/boxMeshSheet.ts` uses the same `boundMeshFace` calculation directly for each ordinal. Physics's `prepareGarmentTouch` starts with the shared neutral root. After a coordinate change invalidates its boxes, the next hierarchy request uses `src/internal/mesh-query-hierarchy/refitMeshQueryHierarchy.ts` to replace each leaf entry once in the existing partition order, preserving its face ordinal and leaving the neutral root intact. Further requests reuse the refitted boxes until the pose changes. Restoring coordinates gives the same component extrema as a fresh call. Appearance and mass are absent from the calculation.

- satisfied: true
