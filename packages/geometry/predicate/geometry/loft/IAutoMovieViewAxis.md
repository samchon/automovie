# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieViewAxis.IAxis.at` is the section-plane reader declared for the view axes produced by `AutoMovieGeometryViewAxis` and `AutoMovieGeometryViewJointedPath` (implementations in `src/internal/surface-frame/engineViewAxis/*` and `engineViewJointedPath/*`). It returns the world-millimetre origin and orthonormal dimensionless `u`/`v` axes at one physical millimetre station. It is the shared view-axis contract in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one section frame at the requested station is requested; implementations compute the origin and unit chart axes without volume/material properties.
- Shape construction: Inapplicable; a frame (origin plus two orthonormal axes) is read, not a surface shape.
- Spatial queries: Inapplicable; station-parametric evaluation, with each axis builder selecting its own linear/spline/jointed evaluation law.
- Coupling: Origin and chart axes are coupled through the axis's station law (natural cubic for curved, quintic smoothstep turns for jointed, fixed planes for straight/level/parallel), and frame orientation follows the normal `v x u` convention.
- Numerical decisions: Implementations use deterministic binary64 arithmetic and their admitted station/orientation rules; curved/jointed builders enforce their documented unit/orthogonality/turn admissions.
- Approximation: Each builder's declared approximation applies (end-tangent continuation beyond knots, spline/quintic turns, minimal transport twist bound); the report identifies the concrete axis factory for each consumer's requested frame.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Implementations returned by the axis builders own their admitted station data/curves and reuse them across `at` calls without rebuilding; no global or hidden cache is introduced by the interface.
- satisfied: true

# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
Optional `IAxis.jet` is implemented by axis owners that supply analytic derivatives through `AutoMovieGeometryViewAxisJet.fixed`/`parameter` and the jointed/curved axis builders; it returns the frame and its first two derivatives at a station or in a selected root/angle coordinate, or null where unavailable. It owns optional frame-jet access in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the frame jet only when an analytic owner provides it; the optional member lets owners without derivatives omit implementation.
- Shape construction: Inapplicable; derivatives of a frame, not surface geometry.
- Spatial queries: Inapplicable; direct analytic derivative evaluation at one station.
- Coupling: Station/parameter coordinate selection is coupled to the frame derivatives (station derivatives by default; kernel-root/angle maps select a different coordinate through `AutoMovieGeometryViewParameter`), returning null when the owner cannot supply the requested derivatives.
- Numerical decisions: Analytic jets use deterministic binary64 formulas in the owning engine; singular parameter endpoints/quotient unavailability yield null per contract.
- Approximation: Jets are analytic derivatives of the same frame law; where an owner cannot supply them the contract returns null rather than approximating missing derivatives.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Jets derive from the same owned axis data reused across calls; no additional cache is required or hidden.
- satisfied: true

# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.marks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
Optional `IAxis.marks` is implemented by axis owners to return the rising stations where section planes should be placed (knots, turn ends, roll ends, outline knots/reversals/bends), independent of a drawing error bound. It owns station-mark reporting in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests rising stations within/around the drawn `[from,to]` range for the given deviation; implementations report structural marks rather than attempting continuity production.
- Shape construction: Inapplicable; station numbers only, no surface construction.
- Spatial queries: Inapplicable; station-list construction from the axis's own knots/turns/bends.
- Coupling: Axis knot/turn/roll data, the drawn range and `deviation` are coupled where the owner searches bends that could hide between chord probes; owners without hidden bends still expose knots/turn ends.
- Numerical decisions: Station arithmetic is deterministic binary64 in each builder; marks are explicitly documented not to give a rotating-frame error bound.
- Approximation: Marks are discrete sampling advice, not an error bound; the contract states this limitation rather than claiming bounded frame interpolation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Marks are computed from owned axis data when requested and returned in a caller-owned array; no hidden cache exists.
- satisfied: true
