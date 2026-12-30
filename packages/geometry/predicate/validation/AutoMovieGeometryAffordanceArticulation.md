# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.kinds

[Public definition](../../src/validation/AutoMovieGeometryAffordanceArticulation.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns publishing the canonical articulation joint kinds (`ARTICULATION_KINDS`) in [AutoMovieGeometryAffordanceArticulation.ts](../../src/validation/AutoMovieGeometryAffordanceArticulation.ts) so model compilation and affordance validation share one joint-kind vocabulary without caller-specific rules. Verified for `"hinge"`/`"slider"` membership and mutation isolation across calls in [AutoMovieGeometryAffordanceArticulation.test.ts](../../src/validation/AutoMovieGeometryAffordanceArticulation.test.ts) (passed in CI `unit (engine)` on an earlier revision, zero WIP edits on transitive sources).

[src/validation/AutoMovieGeometryAffordanceArticulation.test.ts#kinds returns a fresh list of articulation joint kinds without aliasing](../../src/validation/AutoMovieGeometryAffordanceArticulation.test.ts#L16) checks hinge and slider membership and changes one returned array to expose accidental sharing. Consumer agreement with the current model declaration still needs execution.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryAffordanceArticulation.ts:22-24`; copies the small constant tuple `[...ARTICULATION_KINDS]` directly.
- Shape construction: Reviewed and inapplicable; returns string literals.
- Spatial queries: Reviewed and inapplicable; constant-size copy.
- Coupling: Reviewed and applied to shared `ARTICULATION_KINDS`.
- Numerical decisions: Reviewed and inapplicable; discrete vocabulary strings.
- Approximation: Reviewed and inapplicable; exact enum list.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; returns a fresh unaliased array each call so caller mutations cannot corrupt `ARTICULATION_KINDS` (`AutoMovieGeometryAffordanceArticulation.test.ts`, CI). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: false

# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.surfaceCarrier

[Public definition](../../src/validation/AutoMovieGeometryAffordanceArticulation.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified. [surfaceCarrier](../../src/internal/affordance-admission/surfaceCarrier.ts) rejects duplicate matching IDs before accepting an undeformed driven part. Exercise sole and named parts separately.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns resolving the sole undeformed rigid model part carrying an articulated surface (`surface.rides`, disambiguated by `surface.materialPart`) in [surfaceCarrier.ts](../../src/internal/affordance-admission/surfaceCarrier.ts) without caller-specific rules. Verified across hinge and slider rigs, ambiguous multi-part joints, missing rides or affordances, and bone-attached rejection in [AutoMovieGeometryAffordanceArticulation.test.ts](../../src/validation/AutoMovieGeometryAffordanceArticulation.test.ts) (passed in CI `unit (engine)` on an earlier revision, zero WIP edits on transitive sources).

[src/validation/AutoMovieGeometryAffordanceArticulation.test.ts#surfaceCarrier resolves unique rigid carriers across hinge and slider rigs and returns undefined when missing, ambiguous, or deformable](../../src/validation/AutoMovieGeometryAffordanceArticulation.test.ts#L25) checks unique rigid carriers and rejects ambiguous, missing and deformable ones. The current model-validation path still needs execution against edited linkage.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/affordance-admission/surfaceCarrier.ts:15-33` (earlier result `2/2`): replaced both `.filter(...)` array allocations with single-pass loops that short-circuit immediately to `undefined` on a second matching id.
- Shape construction: Reviewed and inapplicable; lookup over existing affordances and parts.
- Spatial queries: Reviewed and inapplicable; id lookup over model tables.
- Coupling: Reviewed and applied; verifies joint uniqueness, `mounted.includes(chosen)`, part uniqueness, and rigidity in one helper.
- Numerical decisions: Reviewed and applied; previously verified across hinge/slider rigs, ambiguous multi-part joints, bone-attached parts, skinned meshes, morph-target meshes, and duplicate joint/part ids in `AutoMovieGeometryAffordanceArticulation.test.ts` (earlier result `2/2`).
- Approximation: Reviewed and inapplicable; exact identifier and metadata checks.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryAffordanceArticulation.test.ts`, CI). Direct linear scan over model affordance and part lists builds no spatial, loft, winding, or skin index, and firsthand source audit of `surfaceCarrier.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: false
