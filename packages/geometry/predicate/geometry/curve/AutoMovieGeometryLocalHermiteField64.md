# src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts#AutoMovieGeometryLocalHermiteField64.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Cubic paths at increasing stations determine a surface that runs through them. [prepareLocalHermiteField](../../../src/internal/local-hermite-field/prepareLocalHermiteField.ts) gives the cells between two stations, or the position and both derivatives on one. [planLocalHermite64](../../../src/internal/curve/engineCurve/planLocalHermite64.ts) divides the cells to a tolerance for [tessellateLocalHermite64](../../../src/internal/curve/engineCurve/tessellateLocalHermite64.ts), and both report a failed read as the reason for an omitted interval. Constructing such a surface and preparing it for repeated reads is Geometry's work.

The field answers two kinds of request over the same paths. The plan bounds the error of whole cells, and the mesh places each vertex on a station from its position and both derivatives. The chosen law, quadratic or ruled, is an input. Paths may have different numbers of spans, and the cells end where the joints of the paths do. The refusals concern the order of the stations, the form of the paths and binary64.

[Line 42](../../../src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#L42) prepares straight paths in two frames and at two scales with both laws. [Line 157](../../../src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#L157) uses curved paths of several spans, a large translation and an edit of the paths after the preparation. The [internal cases](../../../src/internal/local-hermite-field/prepareLocalHermiteField.test.ts) compare the ends of uneven cells with the derivative on their station and check each refusal. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#verifies CurveGrid64.tessellate and LocalHermiteField64.prepare across scales, axes and refusals`

`src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#verifies monotonic span grouping, ruled stencil skip, translation invariance, and edit/undo parity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation forms only the station weights, and none for the ruled law. An interval is divided when it is read, so an interval that nobody reads costs nothing. A reading on a station evaluates two or three paths and no cell. No mesh or mass is requested or built.
- Shape construction: Applied. Each cell holds four rows of four controls, which is the surface itself and not a sample of it. Its phase limits are the joints of the paths that it depends on, so no cell crosses a joint.
- Spatial queries: Applied. The pieces of a path are walked once along the phases of an interval. A reading on a station finds its piece by bisection.
- Coupling: Applied. The quadratic law reaches one path beyond each side of the interval and the ruled law none, so an edited path changes at most four intervals. Both ends of a cell weight the same differences of paths.
- Numerical decisions: Applied. Differences of paths are taken before they are weighted, so a translation common to all paths cancels first. Station weights are ratios to the larger spacing, whose sum cannot overflow. The path partial comes from the shared [cubic rate](../../../src/internal/curve/engineCurveMath64/derivative.ts), which keeps a representable rate over a phase width whose reciprocal overflows. A spacing, a derivative or a control outside binary64 throws.
- Approximation: None is made in real arithmetic to the chosen law, because cutting a cubic and forming the cubic between two derivatives are exact there. For controls up to M and u = 2^-53 a cut control is within about 36Mu. A ruled row blends two of them and adds about 5Mu. The quadratic law weights its differences by at most two in size, so with r the larger spacing over the smaller one between neighbours a row is within about 110(1 + r)Mu. The surface between the paths is the requested rule and bounds no other form.

At a station width of 2^-1074 the cell returned duplicated endpoints where the linear jet requires equally spaced controls. The shared [Hermite grid builder](../../../src/internal/bernstein-polynomials/prepareBernsteinHermiteGrid.ts) now multiplies by the rate before dividing such a width by three. The [linear jet case](../../../src/internal/local-hermite-field/prepareLocalHermiteField.test.ts) then passed with exact control spacing of 2^-74 and station rate of 3 × 2^1000.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The field owns copies of the paths and keeps what its reads form. A path supports up to four intervals, and an interval's differences support up to three. Each cut and each difference is therefore kept by its phases and formed once wherever neighbouring intervals share their joints. Joints that differ give other phases, for which it is formed anew. A read that failed fails again in the same way, because every check runs on each read.

Reading one interval alone gains nothing from this and costs a few map entries, whose number is bounded by the cells that were read. Every returned grid consists of new points, so a caller may change it without changing a later read. An edited path needs a new field, and the old one keeps its answers. Nothing is kept outside the field.

An [internal case](../../../src/internal/local-hermite-field/prepareLocalHermiteField.test.ts) counts the formed pieces of a sweep over all intervals. For n paths of two halves it allows 2n cuts and 2(n − 1) differences, none in a second sweep, and expects more from a separate field for each interval. It passed locally.

- satisfied: true
