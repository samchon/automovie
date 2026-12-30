# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.fixed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxisJet.fixed](../../../src/geometry/surface/AutoMovieGeometryViewAxisJet.ts), through [fixed.ts](../../../src/internal/surface-frame/engineViewAxisJet/fixed.ts), packages a supplied section value and moving-origin derivatives for straight, drifting and parallel frames.

[AutoMovieGeometryViewAxisJet.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts) checks fixed-direction zeros and derivative isolation. Compare two different nonzero origin rates.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts#builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Copy two triples and supply four zero triples. No frame computation, mesh or mass is requested.
- Shape construction: The value is already constructed. No resampling of its plane is necessary.
- Spatial queries: The frame is supplied, so no spatial candidate is needed.
- Coupling: Constant chart directions have vanishing first and second derivatives independently of origin drift.
- Numerical decisions: No numerical admission or exact sign computation is needed for copies and zeros.
- Approximation: Compare derivative components directly. The constant basis law needs no fitted rates.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep the supplied value and copy both derivative tuples. Change the caller rates and check that prior derivative rows and subsequent fresh rows remain independent.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.parameter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewAxisJet.parameter](../../../src/geometry/surface/AutoMovieGeometryViewAxisJet.ts), through [parameter.ts](../../../src/internal/surface-frame/engineViewAxisJet/parameter.ts), carries the first and second derivatives of origin and both axes into one selected coordinate while retaining the supplied frame value.

[AutoMovieGeometryViewAxisJet.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts) covers the identity reference and root derivatives. Include a huge inverse slope with a zero or very small second derivative.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts#guards O(1) input reads, extreme scales, chain-rule overflow refusal, and edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Identity returns the same jet. Otherwise one inverse pair serves nine components instead of nine inverse evaluations. No geometry or mass is built.
- Shape construction: The operation preserves the supplied frame, including its orientation.
- Spatial queries: The same station is used for all components without search.
- Coupling: The first derivative multiplies the inverse slope. The second adds curvature times slope squared and rate times inverse curvature.
- Numerical decisions: When the square overflows or falls below the normal range, apply the slope twice to each curvature. A tiny curvature times a large slope can fit even when its squared factor cannot. The curvature and drift may overflow separately even when the sum fits. [composeCurvature](../../../src/internal/curve/engineViewParameter/composeCurvature.ts) lifts both products to a common integer grid on overflow, tiny results or substantial cancellation, then rounds their sum once. One cached square serves all nine frame components. Each component can request at most one exact composition. Compare zero such calls for an ordinary orthogonal frame with one per cancelling component on the same parameter map.
- Approximation: Compare with directly differentiated moving frames at both poles and in the interior, keeping first and second derivative errors separate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The inverse pair and square are local to the call. Editing the coordinate changes derivative rows only. Compare both restored rows and the retained frame identity with a fresh conversion.

- satisfied: false

