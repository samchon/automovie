# src/geometry/surface/AutoMovieGeometryHermitePatch.ts#AutoMovieGeometryHermitePatch.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryHermitePatch.evaluate](../../../src/geometry/surface/AutoMovieGeometryHermitePatch.ts) uses [evaluateHermitePatchNetwork](../../../src/internal/hermite-patch/evaluateHermitePatchNetwork.ts) to mesh four-sided Hermite-Coons patches. Geometry shares sampled curves across neighbouring patches and evaluates only the interior points. The caller supplies the boundaries, transverse derivatives, creases, owners and charts. Only Human's [layout comparison test](../../../../human/src/internal/profile-loft/layout/compareHumanJunctionLayouts.test.ts) calls the [junction trial](../../../../human/src/internal/test/layout/evaluateHumanJunctionTrial.ts). For a direct patch, the trial reads the mesh, seam angles, tangent gaps, folded face count and work counts.

A patch whose four sides do not meet at its corners raises a RangeError instead of leaving a crack. So do unknown curves, unequal sample or tangent counts, and coordinates whose size overflows.

`src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#independent contact margins stay physically separate even when their positions coincide` checks separate margins. `src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#reordering patches across a shared boundary preserves per-owner attribution and charts` checks attribution. No test covers a patch with one open corner or the overflow refusal. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A grid of c columns and r rows evaluates (c minus 2) times (r minus 2) interior points and reads its border from the curves. No mass and no second mesh are made. `evaluations` returns the count.
- Shape construction: Reviewed and applied. The two directional Hermite blends are added and their common corner blend is subtracted, with zero twist. A seam has one tangent plane where both patches read declared derivatives that agree with the crossing curves at both ends. A side without derivatives follows the chords of its own patch, so its seam keeps the angle of those chords. One curve gives the border of both patches, so a seam has no gap.
- Spatial queries: Reviewed and applied. Curve ends within a billionth of the network's extent are one physical vertex. The tolerance adds four units of coordinate rounding and does not otherwise grow with the distance from the origin. A hash finds the candidates in 27 cells, each wider than the tolerance, so none is missed. The nearest wins, then the lowest number.
- Coupling: Reviewed and applied. Interior samples are independent once the borders are given, so no system is solved.
- Numerical decisions: Reviewed and applied. Edges are scaled by one power of two from the extent before their cross products, so a sound face is not counted as folded at an extreme size. [maximumNormalAngle](../../../src/internal/mesh-topology/maximumNormalAngle.ts) orders angles without losing small ones. `foldedFaces` counts triangles without area. It does not find faces that turn over.
- Approximation: Reviewed, and no fit is made. The input states curves only at their samples, so the mesh is exact at the borders. Between samples it is flat, and the operation returns no distance to a smooth surface. The caller chooses the samples, and the junction trial measures the mesh at its own probes in millimetres. The tangent gap compares the boundary normals of both patches at every sample of a shared curve, both ends included. The derivative along the curve is a difference of neighbouring samples, one-sided at an end. A sample without a normal is left out. The gap describes the samples and not the curve between them, and the seam angle includes the facets.

`src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#shared border curves with matching transverse derivatives stay watertight and G1 across cylinder patches` checks radii, seams and the gap. `src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#scales invariantly across 1e-10..1e7, distinguishes creases and folded faces, refuses invalid inputs, and converges deterministically` checks sizes, creases and folds. `src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#a small network far from the origin keeps its corners apart and its seam whole` compares the vertices of a network with those of the same network far away.

No test covers two ends that compete for one weld, a border of two samples with a real gap, a gap only at a curve's end or sizes near the exponent limits. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every curve is numbered once and serves all incident patches. Output arrays are sized from the curve counts before evaluation, and one index grid serves all patches. `allocatedBytes` counts the returned arrays and both normal work arrays.

The operation retains nothing between calls, so a changed curve evaluates the whole network again and an undo gives the first answer. That suits the trial, which evaluates each network once. Appearance and mass are not inputs.

`src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#scales invariantly across 1e-10..1e7, distinguishes creases and folded faces, refuses invalid inputs, and converges deterministically` compares repeated calls. No test edits a derivative and restores it. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true
