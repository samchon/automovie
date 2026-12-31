# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.isValidControls

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The controls are valid when the tolerance is positive and finite, the optional direction sine lies strictly between zero and one, the plane, cell and vertex budgets are positive integers and the event budget is a nonnegative integer.

[AutoMovieGeometryConvexSupportLoft.isValidControls](../../../src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts) calls [isValidControls](../../../src/internal/loft/engineConvexSupportLoft/isValidControls.ts). [realize](../../../src/internal/loft/engineConvexSupportLoft/realize.ts) asks it before any plane is read.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#verifies ConvexSupportLoft.isValidControls and realize across scales, frames and refusals`

`src/internal/loft/engineConvexSupportLoft/isValidControls.test.ts#accepts positive budgets, a zero event budget and a sine inside (0, 1)`

`src/internal/loft/engineConvexSupportLoft/isValidControls.test.ts#rejects each control outside its domain`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller needs one boolean from six fields. No plane, face or mass is read.
- Shape construction: Reviewed and applied. An invalid control ends `realize` before it builds anything.
- Spatial queries: Reviewed and rejected. No place is searched.
- Coupling: Reviewed and rejected. Each field is checked alone. Valid controls do not promise that a loft fits its budgets.
- Numerical decisions: Reviewed and applied. The domains are stated as direct comparisons, so both ends of each interval are exact. No geometric sign is decided.
- Approximation: Reviewed and rejected. The check admits the tolerance and says nothing about the error of a loft.

At most 13 checks decide a call. No case counts them or shows that an invalid control stops `realize` before the first plane is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is prepared or kept. `realize` checks the controls once per request. Any changed control needs a new check. The answer depends on the six fields alone, so an undo gives the former answer. No case changes one budget and restores it.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.realize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A convex section is the common inside of half-planes whose offsets are cubics of the height. The operation returns the open side surface of that section over its spans, standing upright or carried by authored frames. Planes can begin or stop to bound the section within a span.

[AutoMovieGeometryConvexSupportLoft.realize](../../../src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts) calls [realize](../../../src/internal/loft/engineConvexSupportLoft/realize.ts). It admits the input, places the spans, plans the corners with [planSupportLoft64](../../../src/internal/loft/planSupportLoft64.ts) and emits the mesh with [emitSupportLoft64](../../../src/internal/loft/emitSupportLoft64.ts).

Recovery fits a loft to outlines with it in `packages/recovery/src/internal/image-loft-fitting/fitRecoveryImageSupportLoft.ts` and compiles one in `packages/recovery/src/internal/loft-compilation/compileRecoverySupportLoft.ts`. No rule of the operation names a figure or a model.

A refusal names the field it belongs to. A budget that runs out keeps the finished intervals in the failure.

An earlier run recorded failures of separate enclosure and mesh admission controls. The support loft cases below passed locally. They do not settle the separate failures.

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#distinguishes an inactive support from a double contact and two crossings`

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#verifies ConvexSupportLoft.isValidControls and realize across scales, frames and refusals`

`src/internal/loft/engineConvexSupportLoft/realize.test.ts#carries the box through authored frames, lying down and round a bend`

`src/internal/loft/engineConvexSupportLoft/realize.test.ts#refuses frames that miss a station, lose a right angle or fold the loft`

`src/internal/loft/engineConvexSupportLoft/realize.test.ts#keeps the first lateral span when the second exceeds a work budget`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller gets the side surface with its normals, boundary lines and shared vertices. No cap, volume or mass is computed.
- Shape construction: Reviewed and applied. Rows are added only where the tolerance asks for them. For the public pair of one curved and one flat span, at most 8(n + 3) vertices replace the 8(2n + 1) of evenly spaced rows at the same error. Each row places its section and evaluates its offsets once for all faces.
- Spatial queries: Reviewed and applied. P planes give at most P(P − 1)/2 pairs. A pair is dropped over a whole span only if a third plane excludes all four of its Bernstein controls. A rounded test finds the candidate plane first, and exact determinant signs confirm it. The rounding allowance of a pair is computed once and serves all its candidate planes and controls.
- Coupling: Reviewed and applied. A corner solves two line equations in closed form. The planes that bound the section change only where three planes meet, so each interval between such events keeps one set of corners.
- Numerical decisions: Reviewed and applied. Events are the roots of an integer polynomial built from the authored coordinates, isolated before any station is rounded. A triple without a change of sign among its four controls needs no root search. Each emitted corner is checked against every plane of its section, and the area of each triangle is decided by exact signs. Two events that binary64 cannot tell apart are refused. The returned mesh is still marked as numerical and not certified.
- Approximation: Reviewed and applied. The number of rows follows from the second derivative of the corner paths and the turn of an edge between two rows. The tolerance divides in the order that keeps a tiny curvature from vanishing.

These controls are missing: a failure in a later face after a valid first interval, a placed edge that collapses, a shared event corner outside a third plane and an overflowing normal. No case counts the dropped pairs or root searches.

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#refines only the curved span at a shared face error bound`

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#admits the active pair at the sine limit and rejects a weaker pair`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One plan serves the whole emission. Corners at a station shared by two intervals or spans are emitted once and named by their plane pair, so neighbours use the same vertex. Nothing survives the request. A changed offset, plane, frame, budget or tolerance needs a new loft.

The curved public case compares an edit and its undo with a fresh loft by their positions and indices. It does not show which intervals an edit leaves unchanged, and it passed locally.

`src/geometry/loft/AutoMovieGeometryConvexSupportLoft.test.ts#refuses non-finite/out-of-domain controls and verifies curved support envelope residual, transitions and edit/undo parity`

- satisfied: true
