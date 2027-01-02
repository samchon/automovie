# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`create` forwards an outline declaration and optional ends to `src/internal/curve/engineViewOutline/create.ts#create`, returning copied knots with finite station/value/derivatives and interpolation admission or a diagnostic. It owns shared view-outline preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one prepared outline result; knots and ends are copied/admitted and spline/quintic knot jets prepared once.
- Shape construction: The outline source (default natural cubic or explicitly requested C2 quintic knot jets/range) is constructed from the declared knots, with closing parts supplying pole parameter/closure admission as documented; no section surface admitted yet.
- Spatial queries: Inapplicable; one-dimensional scalar source preparation.
- Coupling: Knot station/value/derivative finiteness, ends, closure parameter and requested interpolation order are coupled into admission; refused premises return diagnostics.
- Numerical decisions: Binary64 spline/quintic jet/range preparation in `engineViewOutline/create.ts`; nonrepresentable interpolation returns its finding.
- Approximation: Exact declared spline/quintic source construction; the doc explicitly states a natural cubic can overshoot and the admitted range bounds only the scalar on its knot span.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned outline result owns copied knots and prepared interpolation data reused by critical/support/distance/read operations; no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.criticalStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`criticalStations` forwards an outline to `src/internal/curve/engineViewOutline/criticalStations.ts#criticalStations`, listing isolated interior zero-slope stations alongside named knots. It owns shared outline critical-station analysis in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests station numbers of zero-slope points and knots; each span's derivative polynomial is solved analytically/bounded-degree.
- Shape construction: Inapplicable; scalar derivative roots only, no geometry constructed.
- Spatial queries: Inapplicable; per-span root solving.
- Coupling: Natural-cubic derivative quadratics and quintic derivative quartics use separate bounded-degree solvers with coefficient rescaling to prevent overflow; source parameters are inverted analytically rather than inferred from sections.
- Numerical decisions: Binary64 derivative polynomial root solving with rescaling in `criticalStations.ts`; constant spans report no isolated roots.
- Approximation: Root solutions follow the implemented polynomial solvers; degenerate roots follow the documented bounded-degree handling.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless relative to global state; reads the supplied outline's prepared knots; no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.supportStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`supportStations` forwards an outline, slope, value scale and domain to `src/internal/curve/engineViewOutline/supportStations.ts#supportStations`, returning candidate support stations of `slope*s + valueScale*source(s)` on the closed subdomain. It owns shared support-station analysis in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests candidate stations/result; the derivative of the weighted scalar is solved on the requested domain.
- Shape construction: Inapplicable; scalar station analysis only.
- Spatial queries: Inapplicable; one-dimensional domain root analysis.
- Coupling: Outline interpolation, slope/valueScale weighting and domain bounds are coupled; invalid domain/premises return findings.
- Numerical decisions: Binary64 derivative-root analysis in `supportStations.ts` with the outline's admitted scalars.
- Approximation: Candidates come from the implemented derivative solver over the declared source interpolation; no hidden sampling approximation claimed beyond that.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returns fresh station list/result, no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.distanceStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`distanceStations` forwards an outline, target point coordinates and domain to `src/internal/curve/engineViewOutline/distanceStations.ts#distanceStations`, returning candidate stations for squared distance from the scalar graph to the fixed target. It owns shared distance-station analysis in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests candidate stationary-distance stations on the domain; derivative of squared distance combines scalar value/slope and target offsets.
- Shape construction: Inapplicable; scalar graph distance analysis only.
- Spatial queries: Inapplicable; one-dimensional station analysis over the declared domain.
- Coupling: Target station/value, outline interpolation/slope and domain bounds are coupled in the squared-distance derivative.
- Numerical decisions: Binary64 station/derivative analysis in `distanceStations.ts`; invalid/empty premises return findings.
- Approximation: Candidates follow the declared outline interpolation and squared-distance derivative; no additional sub-sampling claimed.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh result per call, no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`scale` forwards an outline and station/value scale factors to `src/internal/curve/engineViewOutline/scale.ts#scale`, rescaling source units without changing interpolation coordinate or scalar meaning. It owns shared outline unit scaling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One scaled outline is requested; knots/ends/derivatives are transformed once by the scale factors.
- Shape construction: Inapplicable; scalar outline declaration transformed, no mesh constructed.
- Spatial queries: Inapplicable; scalar data scaling.
- Coupling: Station coordinates, values and coherent derivative orders are coupled under the two scale factors so interpolation meaning is preserved.
- Numerical decisions: Binary64 multiplication of coordinates/values/derivatives in `scale.ts`.
- Approximation: Exact linear unit rescaling in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns a fresh scaled outline, no cache.
- satisfied: true
