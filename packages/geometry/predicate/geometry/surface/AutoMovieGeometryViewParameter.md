# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards an optional outline parameter to `src/internal/curve/engineViewParameter/prepare.ts#prepare`, returning a copied root/angle map with finite kernel-millimetre endpoints or its diagnostic; undefined keeps station identity. It owns shared view-parameter admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests an admitted map or finding; endpoints and span are checked once.
- Shape construction: Inapplicable; scalar parameter map admission only.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Map type (`root`/`angle`), finite endpoints and positive representable span for angle maps are coupled; invalid maps return findings.
- Numerical decisions: Binary64 finite/span checks in `prepare.ts`.
- Approximation: Exact admission; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returns copied admitted map, no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`at` forwards a parameter map and station to `src/internal/curve/engineViewParameter/at.ts#at`, mapping station to parameter coordinate and clamping within relative tolerance of the domain span. It owns shared station-to-parameter mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One mapped scalar is requested; direct formula per map type (identity/root/angle).
- Shape construction: Inapplicable; scalar mapping.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: Station, map endpoints/span and relative tolerance (`AutoMovieGeometryConstructionRelativeTolerance`, 5e-3) are coupled; farther stations throw.
- Numerical decisions: Binary64 root/angle formulas and tolerance boundary handling in `at.ts`.
- Approximation: Endpoint tolerance is the declared dimensionless admission allowance; no other approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.contains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`contains` forwards a map and station to `src/internal/curve/engineViewParameter/contains.ts#contains`, reporting whether the station lies in the map domain including the endpoint tolerance of `at`. It owns shared parameter-domain testing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One Boolean domain membership is requested; direct comparison against domain bounds.
- Shape construction: Inapplicable; scalar domain check.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Domain endpoints/span and the same relative endpoint tolerance used by `at` are coupled so domain tests and mapping agree.
- Numerical decisions: Binary64 comparison/tolerance in `contains.ts` and shared parameter helpers.
- Approximation: Endpoint tolerance is explicit; no hidden widening beyond the declared relative tolerance.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jetRepresentable

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`jetRepresentable` forwards a map and station to `src/internal/curve/engineViewParameter/jetRepresentable.ts#jetRepresentable`, reporting whether jet quotients are representable at that station (true at singular endpoints where no quotient exists). It owns shared derivative-representability admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One Boolean representability answer is requested; checks root/power quotients near poles/endpoints.
- Shape construction: Inapplicable; scalar derivative-representability check.
- Spatial queries: Inapplicable; direct evaluation.
- Coupling: Map type/endpoints, station and underflow of root/power terms are coupled; endpoints return true without a quotient.
- Numerical decisions: Binary64 underflow/overflow threshold checks in `jetRepresentable.ts`/`dividesBinary64.ts`.
- Approximation: Conservative representability test; refuses nonrepresentable quotients rather than approximating them.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.station

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`station` forwards a map and coordinate `x` to `src/internal/curve/engineViewParameter/station.ts#station`, inverting an admitted in-span source parameter back to station. It owns shared parameter-to-station inversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One inverted station value is requested; analytic inverse formula per map type.
- Shape construction: Inapplicable; scalar inversion only.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: Map endpoints/span and `x` are coupled in the analytic inverse; invalid/out-of-domain inputs reject per helper admission.
- Numerical decisions: Binary64 analytic inverse in `station.ts`.
- Approximation: Exact analytic inverse of the map in binary64; no iterative approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`jet` forwards a map and station to `src/internal/curve/engineViewParameter/jet.ts#jet`, returning first/second parameter derivatives in station or null at singular endpoints. It owns shared parameter-jet derivatives in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A two-value derivative pair or null is requested; analytic differentiation of the map.
- Shape construction: Inapplicable; scalar derivative computation.
- Spatial queries: Inapplicable; direct derivative evaluation.
- Coupling: Map formulation/endpoints and station are coupled via derivative formulas; singular endpoints return null rather than nonfinite values.
- Numerical decisions: Binary64 derivative formulas in `jet.ts`.
- Approximation: Exact analytic derivatives of the map in binary64; singularities reported as null.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.inverseJet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`inverseJet` forwards a map and station to `src/internal/curve/engineViewParameter/inverseJet.ts#inverseJet`, returning the first two derivatives of station in the selected coordinate including finite pole limit, or null outside the square root domain. It owns shared inverse parameter jets in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A two-value derivative pair or null is requested; analytic inverse derivative with pole limit.
- Shape construction: Inapplicable; scalar inverse derivative.
- Spatial queries: Inapplicable; direct derivative evaluation.
- Coupling: Map domain/type, station and square-root domain are coupled; outside domain returns null and finite pole limits are computed.
- Numerical decisions: Binary64 inverse derivative/pole evaluation in `inverseJet.ts`.
- Approximation: Exact analytic inverse derivatives in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.transferJet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`transferJet` forwards source/target maps and station to `src/internal/curve/engineViewParameter/transferJet.ts#transferJet`, returning derivatives of one coordinate in another via chain rule, or null outside domains/where a quotient or product leaves binary64. It owns shared coordinate-to-coordinate derivative transfer in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A two-value derivative pair or null is requested; analytic chain-rule composition of source/target jets.
- Shape construction: Inapplicable; scalar derivative transfer.
- Spatial queries: Inapplicable; direct formula evaluation.
- Coupling: Source and target maps' domains, station jets and chain-rule quotients/products are coupled; nonexistent/nonrepresentable results return null.
- Numerical decisions: Binary64 chain-rule arithmetic in `transferJet.ts`/`transferSharedAngleJet.ts` with overflow/underflow guards.
- Approximation: Exact analytic transfer in binary64; unresolved/nonrepresentable cases return null instead of rounding into false values.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true
