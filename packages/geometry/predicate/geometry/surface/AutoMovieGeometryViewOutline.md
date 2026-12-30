# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewOutline.create](../../../src/geometry/surface/AutoMovieGeometryViewOutline.ts) uses [create.ts](../../../src/internal/curve/engineViewOutline/create.ts) with [public cases](../../../src/geometry/surface/AutoMovieGeometryViewOutline.test.ts).

`src/internal/curve/engineViewOutline/create.ts` copies the scalar knots, checks spacing and any pole constraints and prepares a natural spline in station, root distance or angle. A range or any jet requests Hermite interpolation. `create.test.ts` checks pole and parameter choices. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` was in a focused run on an earlier working tree that passed 38 cases. Geometry must verify the changed outline and root paths in the full suite.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#verifies create, criticalStations, supportStations, distanceStations and scale across scales and refusals` and `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#prunes subdomain queries in O(log N + K), reads knots once on create, and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Scalar admission builds no shape or mass aggregate. The public test counts one indexed source read per knot at 32 and 64 knots. A range can request Hermite preparation without pole constraints.
- Shape construction: `createNaturalSpline` supplies the base curvatures. `createViewHermite` adds jet or range constraints. No mesh or mass is requested.
- Spatial queries: Input order determines adjacent spans. No spatial index is required.
- Coupling: [mapStation](../../../src/internal/curve/engineViewParameter/mapStation.ts) admits and maps each abscissa once. The natural spline couples neighbouring curvatures. The Hermite path uses the resulting spline and authored knots.
- Numerical decisions: `create.test.ts` checks unordered knots and crossed poles. The implementation rejects unrepresentable derivative coefficients and curvatures.
- Approximation: Geometry needs independent interior values and work counts for the range and jet paths.

Compare n input reads with two separate n-knot passes. Check knot values, clamped ranges and ordered refusal paths independently for a natural cubic and a constrained quintic.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/curve/engineViewOutline/create.ts` returns copied knots and spline arrays. `create.test.ts` distinguishes the copied knot from its input. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` compares query results after fresh preparation of the original knots. Geometry must verify the changed spline call and new read counts in the full suite.

Record one preparation for new knots and zero for repeated readers. A range or parameter edit can invalidate coefficients even if station values stay fixed.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.criticalStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewOutline.criticalStations](../../../src/geometry/surface/AutoMovieGeometryViewOutline.ts) uses [criticalStations.ts](../../../src/internal/curve/engineViewOutline/criticalStations.ts) with [public cases](../../../src/geometry/surface/AutoMovieGeometryViewOutline.test.ts).

`src/internal/curve/engineViewOutline/criticalStations.ts` includes every named station for both natural and Hermite spans. It merges these with isolated roots and sorts unique stations. `criticalStations.test.ts` checks complete lists for a straight span and both turning representations, preserving the root-only checks on inputs with no named knots. The new controls await a full passing run.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#verifies create, criticalStations, supportStations, distanceStations and scale across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The operation seeds the list with every named station before selecting a root solver. No mesh or mass work applies. Each cubic span supplies one derivative quadratic. The Hermite branch adds only isolated derivative roots to the same seeded knot list.
- Shape construction: The query returns stations without constructing a surface.
- Spatial queries: Every span can contain a stationary point. There is no spatial pruning.
- Coupling: Spans are independent after preparation. `engineViewParameter/station.ts` converts roots back to stations.
- Numerical decisions: `criticalStations.test.ts` checks two roots during nested conversion. Its Hermite coefficients `[-1, 1, 0, 0, 0]` yield a linear derivative.
- Approximation: Geometry needs a true quartic derivative with known roots and a bound on station error after inversion. `src/internal/curve/engineViewHermite/critical.ts` sends scaled derivatives to `rootsViewPolynomial` in normalized span coordinates.

For n cubic knots allow n minus one quadratic solves and at most two interior roots per span. Compare the complete sorted union against a factored derivative control, including constant spans and knots coincident with roots.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/curve/engineViewOutline/criticalStations.ts` allocates two root slots per cubic query and saves both results before conversion. The nested getter in `criticalStations.test.ts` checks both roots and two reads per iteration. The Hermite branch reads prepared coefficients. Geometry must verify the local buffer change and restored public results in a passing full run.

The output list belongs to one invocation. Changing an ordinate can change roots even if every named station stays fixed. Compare a restored list against a new curve.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.distanceStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewOutline.distanceStations](../../../src/geometry/surface/AutoMovieGeometryViewOutline.ts) uses [distanceStations.ts](../../../src/internal/curve/engineViewOutline/distanceStations.ts) with [public cases](../../../src/geometry/surface/AutoMovieGeometryViewOutline.test.ts).

`src/internal/curve/engineViewOutline/distanceStations.ts` returns candidates for nearest points on the scalar graph, including domain ends and interior knots. It rejects angle parameters and handles singleton domains. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` checks acceptance and refusal. Geometry must verify the changed root path in the full suite and check the complete candidate list on a curved graph.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#verifies create, criticalStations, supportStations, distanceStations and scale across scales and refusals` and `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#prunes subdomain queries in O(log N + K), reads knots once on create, and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: This static graph query builds zero shapes and aggregates zero masses. Only overlapping spans need roots. A single station needs no solve.
- Shape construction: The query reads the prepared graph without meshing it. The [inverse station law](../../../src/internal/curve/engineViewParameter/station.ts) evaluates a root span origin before subtracting the target, including cancellation against the pole.
- Spatial queries: [pushInteriorKnots](../../../src/internal/curve/engineViewOutline/pushInteriorKnots.ts) returns the preceding span during the upper-bound search. If the mapped start rounds across a knot, the parameter search recovers the correct span. For 32 and 64 knots the public narrow-domain test allows `ceil(log2 N) + 4` knot reads and `ceil(log2 N) + 8` abscissa reads. These bounds exclude root work.
- Coupling: Station and ordinate displacements share a normalization factor before forming the derivative of squared distance.
- Numerical decisions: `distanceStations.test.ts` checks the perpendicular foot on a straight line. A public assertion that some station is interior can also pass on a knot.
- Approximation: The `1e-6` threshold in `src/internal/exact-polynomials/STATION_RESOLUTION.ts` applies before station conversion. `distanceStations.test.ts` checks the nearest station and distance on a parabola against the unique root of a strictly increasing cubic. The new control remains unverified.

The first invalid derivative product or overflowing coefficient now stops the solve before a later sum can mix opposite infinities. Compare the sorted candidate list and first refusal with exhaustive span evaluation, including a singleton and an unsupported angle chart.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/curve/engineViewOutline/distanceStations.ts` reads existing knots and coefficients and builds candidates per query. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` counts reads on a narrow interval and compares distance results after undo. That control postdates the passing suite. Geometry must include it in a passing full run.

A target edit invalidates the candidates alone. Count zero outline preparations for a changed target or undo, and compare the minimum squared distance as well as all ties.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewOutline.scale](../../../src/geometry/surface/AutoMovieGeometryViewOutline.ts) uses [scale.ts](../../../src/internal/curve/engineViewOutline/scale.ts) with [public cases](../../../src/geometry/surface/AutoMovieGeometryViewOutline.test.ts).

`src/internal/curve/engineViewOutline/scale.ts` converts the units of an outline declaration for arbitrary values and a positive station multiplier. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` checks station and value conversion and refusal. `src/internal/curve/engineViewOutline/scale.test.ts` checks a root pole, angle endpoints, a jet and a reflected range. The earlier Geometry suite passed 6,338 of 6,338 Geometry tests.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#verifies create, criticalStations, supportStations, distanceStations and scale across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Declaration conversion requests no mass. One map visits the declared knots without solving a spline.
- Shape construction: The result is a declaration. No surface or mass is built.
- Spatial queries: Conversion needs no spatial query.
- Coupling: Stations, poles and angle bounds use the station multiplier. Values and both non-null jet components use the value multiplier alone.
- Numerical decisions: Negative value scaling exchanges the range endpoints. Null bounds remain open. The root example scales the first jet from 3 to 6 with station multiplier 10 and value multiplier 2.
- Approximation: Binary64 multiplication acts directly on the declaration without a fitted curve.

Use independently converted knot records to check all n stations, nullable jets and a one-sided negative range. A fitting control would add a solve with no additional requested output.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/curve/engineViewOutline/scale.ts` imports only types and constructs fresh knot and parameter records. Direct conversion retains no index. The original conversion and refusal cases passed in the earlier Geometry suite. A later round trip in `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` compares restored knots after reciprocal power-of-two scaling. Its focused run on an earlier working tree passed 38 cases.

Changing the value multiplier must preserve the parameter map when the station multiplier is unchanged. Compare detached records after both edits.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.supportStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewOutline.supportStations](../../../src/geometry/surface/AutoMovieGeometryViewOutline.ts) uses [supportStations.ts](../../../src/internal/curve/engineViewOutline/supportStations.ts) with [public cases](../../../src/geometry/surface/AutoMovieGeometryViewOutline.test.ts).

`src/internal/curve/engineViewOutline/supportStations.ts` returns candidates for extrema of a linear functional of station and value, including domain ends and interior knots. The angle path uses `rootsViewSinPolynomial` and can return an interval finding. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` checks acceptance and refusal. Geometry must verify the changed root path in the full suite and check the complete candidate list on a quintic outline.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#verifies create, criticalStations, supportStations, distanceStations and scale across scales and refusals` and `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#prunes subdomain queries in O(log N + K), reads knots once on create, and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With zero valueScale the objective is affine in station. Return the endpoints and intervening knots with zero span solves, shape builds or mass aggregations. Only overlapping spans need roots. The interval must have positive length.
- Shape construction: The query reads the prepared graph without meshing it.
- Spatial queries: The [interior knot scan](../../../src/internal/curve/engineViewOutline/pushInteriorKnots.ts) gives the starting span with one binary search. Check both parameter endpoints before using it. An empty knot list can require a second search. For 32 and 64 knots the public narrow-domain test allows `ceil(log2 N) + 4` knot reads and `ceil(log2 N) + 8` abscissa reads. These bounds exclude root work.
- Coupling: Each span contributes the derivative of the ordinate term plus the station term in the chosen parameter.
- Numerical decisions: `supportStations.test.ts` checks a tilted cubic representation at `2/3` and restricts roots to the requested domain.
- Approximation: The `1e-6` threshold in `src/internal/exact-polynomials/STATION_RESOLUTION.ts` applies before station conversion. `supportStations.test.ts` checks an analytic quintic maximum and both extrema of a linear function of angle. The new controls remain unverified.

Compare all candidates to a full scan, preserving sorted uniqueness, clipped endpoints and interval findings. With k overlapping spans the zero-scale branch avoids k derivative constructions. Otherwise root conversion and error propagation remain part of the work.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/curve/engineViewOutline/supportStations.ts` reads existing knots and coefficients and builds candidates per query. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts` counts reads on a narrow interval and compares support results after undo. That control postdates the passing suite. Geometry must include it in a passing full run.

Changing slope or clipping limits must not prepare the outline again. Compare a restored query with a fresh full span walk, including the angle branch.

- satisfied: false

