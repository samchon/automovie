# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.kinds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryAffordanceArticulation.kinds` returns a fresh copy of `ARTICULATION_KINDS` from `src/internal/affordance-admission/ARTICULATION_KINDS.ts`, covering every articulated joint kind the model schema admits. The declaration list is shared across models rather than tuned to one part, and no physical property is computed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the admitted articulation-kind list is returned; no other property is demanded.
- Shape construction: No shape is constructed; the result is a shallow copy of the constant kinds.
- Spatial queries: No spatial query is performed.
- Coupling: The single constant table is the one owner for kind membership.
- Numerical decisions: No numeric decision is made.
- Approximation: Exact string membership is returned without approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The constant is reused as a module read-only value and copied per call so callers cannot mutate the owner. No hidden cache or geometry preparation exists.

- satisfied: true

# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.surfaceCarrier

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryAffordanceArticulation.surfaceCarrier` forwards the surface, affordances and parts to `src/internal/affordance-admission/surfaceCarrier.ts#surfaceCarrier`, returning the one undeformed rigid part that an articulated surface rides when its articulation and carrier are unambiguous. It applies the same rule to every model surface and performs no volume, mass or inertia calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only carrier selection and its identity are needed; no shape or physical property is computed.
- Shape construction: No shape is constructed; the helper inspects declaration metadata and part records.
- Spatial queries: No spatial query is performed beyond identity matching of affordance references.
- Coupling: Carrier choice is coupled to the articulation's driven part and the declared `materialPart` so all consumers choose the same part.
- Numerical decisions: No numeric decision is made.
- Approximation: No approximation is used; ambiguous or missing carries return `undefined`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads the caller's affordance and part arrays directly without allocating a cache or mutating them; repeated calls with equal inputs give the same carrier.

- satisfied: true
