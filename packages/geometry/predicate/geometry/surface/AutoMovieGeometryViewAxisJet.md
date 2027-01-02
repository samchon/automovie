# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.fixed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`fixed` forwards a frame along with first/second origin derivatives to `src/internal/surface-frame/engineViewAxisJet.ts#fixed`, constructing a frame jet with fixed chart directions and differentiated moving origin. It owns shared frame-jet construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One frame jet value is requested; constant-size assembly from supplied frame/derivatives.
- Shape construction: Inapplicable; derivative record of a section frame, not surface geometry.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Fixed chart axes have zero derivatives while origin derivatives come from the caller; frame/derivative fields are coupled as supplied.
- Numerical decisions: Exact binary64 copies/zero vectors in `engineViewAxisJet.ts`.
- Approximation: No approximation; calls copy the supplied derivatives.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh jet value per call, no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.parameter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`parameter` forwards a station-frame jet, optional coordinate parameter and station to `src/internal/surface-frame/engineViewAxisJet.ts#parameter`, carrying frame derivatives into the selected root/angle coordinate. It owns shared frame-jet coordinate transfer in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the frame jet in another coordinate or null; the helper uses `AutoMovieGeometryViewParameter` derivative transfer terms.
- Shape construction: Inapplicable; derivative-chain transformation of existing frame jets.
- Spatial queries: Inapplicable; coordinate transformation at one station.
- Coupling: Station derivatives, coordinate map derivatives (`inverseJet`/`transferJet`) and frame jets are coupled by the chain rule; unavailable/out-of-domain derivatives return null.
- Numerical decisions: Binary64 derivative chain arithmetic in `engineViewAxisJet.ts`/`engineViewParameter`; absent maps keep station identity.
- Approximation: No approximation beyond binary64 chain-rule arithmetic; null reports unavailable jets.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cached mapping between calls.
- satisfied: true
