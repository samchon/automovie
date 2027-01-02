# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.clone

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`clone` forwards the coefficient array to `src/internal/curve/engineCurveMath64/clone.ts#clone`, copying its first three components into a fresh vector. It owns shared binary64 curve-vector helpers in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only a fresh three-component copy is requested; three array reads and writes.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; element copy only.
- Coupling: None; the helper performs exactly the documented three-component copy.
- Numerical decisions: Exact binary64 value copies, no arithmetic.
- Approximation: None; exact component copy.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh array per call, no cached state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`add` forwards two vectors to `src/internal/curve/engineCurveMath64/add.ts#add`, returning componentwise binary64 sum in the same chart. It owns shared vector arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the vector sum is requested; three additions.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: None; no placement or derivative conversion is performed.
- Numerical decisions: Binary64 componentwise addition in `add.ts`.
- Approximation: None beyond binary64 rounding of the sum.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.sub

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sub` forwards two vectors to `src/internal/curve/engineCurveMath64/sub.ts#sub`, returning componentwise difference in the same chart and units. It owns shared vector arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the vector difference is requested; three subtractions.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: None; no placement or conversion.
- Numerical decisions: Binary64 componentwise subtraction in `sub.ts`.
- Approximation: None beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`scale` forwards a vector and scalar to `src/internal/curve/engineCurveMath64/scale.ts#scale`, multiplying each component by the scalar. It owns shared vector scaling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scaled vector is requested; three multiplications.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: None; the scalar's physical meaning is caller-owned.
- Numerical decisions: Binary64 multiplications in `scale.ts`.
- Approximation: None beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.mix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`mix` forwards two vectors and `t` to `src/internal/curve/engineCurveMath64/mix.ts#mix`, evaluating `a + (b - a)t` without clamping. It owns shared affine vector mixing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the interpolated vector is requested; three component mixes.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: Coordinate mixing is coupled through `mixCoordinate.ts` so each component uses the same order of operations.
- Numerical decisions: Binary64 affine formula in `mix.ts`/`mixCoordinate.ts`; no clamp.
- Approximation: None beyond binary64 rounding; no fitted interpolation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.hermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`hermite` forwards endpoints, derivatives and interval `dy` to `src/internal/curve/engineCurveMath64/hermite.ts#hermite`, returning four cubic Bernstein control triples. It owns shared Hermite-to-Bernstein conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only four control triples are requested; each control combines endpoints/derivatives with `dy/3`.
- Shape construction: The four Bernstein controls are constructed directly from Hermite data with fresh triples, preserving the cubic polynomial law; no sampling or fitting.
- Spatial queries: Inapplicable; no search.
- Coupling: Endpoint values and derivatives are coupled through the cubic basis and `dy` scaling so the resulting Bernstein curve matches the chart derivative convention.
- Numerical decisions: Binary64 arithmetic in `hermite.ts`; caller supplies positive `dy`.
- Approximation: No approximation beyond binary64 rounding; algebraic conversion is exact.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh span controls per call, no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.toHermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`toHermite` forwards four Bernstein controls and chart width to `src/internal/curve/engineCurveMath64/toHermite.ts#toHermite`, computing endpoint positions and derivatives. It owns shared inverse Hermite conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests endpoints and derivatives; only the incident control pair contributes at each endpoint.
- Shape construction: The helper validates the four-control cubic net and conversion law, then computes endpoint derivatives divided by `dy`; noncubic nets and unresolved derivatives throw.
- Spatial queries: Inapplicable; direct algebra.
- Coupling: Endpoint positions and derivatives are coupled algebraically; when binary64 scale/subtraction overflows or a nonzero rate rounds to zero, the quotient is recomputed on a common dyadic grid (`toHermite.ts`).
- Numerical decisions: Certifies endpoint divisions with exact dyadic fallback and rejects nonfinite/zero-rate ambiguity rather than returning silent zeros.
- Approximation: No approximation; algebraic inverse with dyadic fallback for unresolved finite divisions.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh endpoint/derivative triples per call, no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.cubic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`cubic` forwards four vector controls and `t` to `src/internal/curve/engineCurveMath64/cubic.ts#cubic`, evaluating the cubic Bernstein formula. It owns shared cubic evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the vector position at `t` is requested; four-control evaluation.
- Shape construction: Inapplicable; no shape built, only polynomial evaluation.
- Spatial queries: Inapplicable; direct evaluation.
- Coupling: Components share the same Bernstein basis weights.
- Numerical decisions: Binary64 cubic Bernstein evaluation in `cubic.ts`; caller owns range checks.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cached weights or state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.derivative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`derivative` forwards controls, `t` and `dy` to `src/internal/curve/engineCurveMath64/derivative.ts#derivative`, evaluating the cubic derivative divided by physical width `dy`. It owns shared cubic derivative evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the derivative per physical parameter is requested; derivative basis evaluated once per component.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct evaluation.
- Coupling: The cubic basis derivative is coupled with `1/dy` to yield derivative per chart unit.
- Numerical decisions: Binary64 arithmetic in `derivative.ts`; caller owns nonzero `dy` and extrapolated `t`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no retained state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.split

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`split` forwards controls, `t` and affine flag to `src/internal/curve/engineCurveMath64/split.ts#split`, returning two cubic spans via De Casteljau. It owns shared cubic subdivision in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests two spans; one triangular De Casteljau pass produces both.
- Shape construction: Spans retain the same coefficient units and exact endpoint values; the affine flag preserves the chosen blend operation order.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Both children share the computed split point; blend order is coupled to the caller's `affine` choice.
- Numerical decisions: Binary64 blends in `split.ts` following the selected affine or difference order.
- Approximation: No approximation beyond binary64 rounding; no reduction to lower degree.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh spans per call.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.partition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`partition` forwards one cubic, relative widths and affine flag to `src/internal/curve/engineCurveMath64/partition.ts#partition`, subdividing by positive relative widths. It owns shared multi-span partitioning in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests consecutive sub-spans for the supplied width list; each width produces one split.
- Shape construction: Each child retains coefficient units and original parameter correspondence; widths need not sum to one and nonpositive widths reject.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Width fractions, cumulative cut positions and per-cut De Casteljau splits are coupled; a cut rounding to one uses the reverse chart and an unrepresentable fraction rejects rather than silently collapsing a span.
- Numerical decisions: Guarded binary64 fraction/split arithmetic in `partition.ts` with explicit rejection of unrepresentable cuts.
- Approximation: No approximation beyond binary64 rounding; exact subdivision where representable and refusal otherwise.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh span array per call, no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.slopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`slopes` forwards stations and values to `src/internal/curve/engineCurveMath64/slopes.ts#slopes`, calling the PCHIP slope resolver. It owns shared Fritsch-Carlson slope computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one slope per station; one pass over adjacent secants and widths.
- Shape construction: Inapplicable; scalar slope values only, no shape constructed.
- Spatial queries: Inapplicable; direct one-dimensional stencil.
- Coupling: Adjacent secants and widths couple interior slopes; endpoint rules and two-point common secant are selected from the input count, with zero/opposite-sign adjacent secants giving zero interior slope.
- Numerical decisions: Fritsch-Carlson slope rule in binary64 over the finite increasing inputs; helpers reject invalid orders/counts.
- Approximation: No approximation; slopes are the defined PCHIP derivative construction, not a fit residual.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cached slopes or shared mutable state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`fieldSlopes` forwards stations and three-component rows to `src/internal/curve/engineCurveMath64/fieldSlopes.ts#fieldSlopes`, applying scalar PCHIP resolution to every component row. It owns shared field slope computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One slope triple per station per component row is requested; work scales with rows × stations.
- Shape construction: Inapplicable; no geometric shape is built.
- Spatial queries: Inapplicable; direct component loops.
- Coupling: Each component reuses the scalar slope rule per row so all components share station ordering while remaining independent.
- Numerical decisions: Binary64 PCHIP arithmetic per component; inputs must be finite and increasing.
- Approximation: No approximation; defined derivative construction.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh nested arrays per call, no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.angular

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`angular` forwards support points and angular widths to `src/internal/curve/engineCurveMath64/angular.ts#angular`, returning one-third angular derivatives per support. It owns shared periodic angular slope computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one handle-offset vector per support; the periodic slope rule processes every span and component.
- Shape construction: Inapplicable; only derivative handles are produced from supplied support points.
- Spatial queries: Inapplicable; one-dimensional periodic stencil.
- Coupling: Periodic closure couples the last span back to the first support; mismatch counts, nonpositive widths and unrepresentable secants reject.
- Numerical decisions: Binary64 periodic PCHIP-like derivative arithmetic with admission failures thrown by `angular.ts`.
- Approximation: No approximation; defined periodic derivative construction.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh derivative vectors per call, no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.spans

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`spans` forwards support points, one-third handles and widths to `src/internal/curve/engineCurveMath64/spans.ts#spans`, building periodic cubic path spans. It owns shared periodic cubic span construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One cubic span per width is requested; each span combines support point and two scaled handles.
- Shape construction: Cubic controls are built from point/handle/width inputs with layout correspondence checked; outgoing and next incoming handles use the span width, preserving the cubic path law.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Supports, handles and widths are coupled per span and wrapped periodically at closure.
- Numerical decisions: Binary64 control construction in `spans.ts` after layout validation.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh span arrays per call, no retained state.
- satisfied: true
