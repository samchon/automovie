# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.fixed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[fixed.ts](../../../src/internal/surface-frame/engineViewAxisJet/fixed.ts) joins a section frame with the first and second derivatives of its origin, for axes whose chart directions never turn. The derivative readers of straight, level and parallel axes call it.

[evaluateLoftBoundaryEnd.ts](../../../src/internal/part-model/evaluateLoftBoundaryEnd.ts) asks for these rates through [readSectionRates.ts](../../../src/internal/section-form/readSectionRates.ts) at each end of a seam between two parts. The rate of the origin tells how the wall leaves the seam plane, which decides the outward direction and the tangent plane of a smooth seam. A straight tube, an upright column and a column that drifts sideways ask through the same call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation copies two triples and writes four zero triples. It computes no frame, shape or mass.
- Shape construction: Reviewed, nothing to apply. The frame is given.
- Spatial queries: Reviewed, nothing to apply. No place is searched.
- Coupling: Reviewed and applied. Constant directions have zero derivatives whatever the origin does, so nothing is solved.
- Numerical decisions: Reviewed, nothing to decide. Copies and zeros are exact.
- Approximation: Reviewed, nothing to fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation copies both rates and keeps nothing between calls. The frame itself is passed through without a copy, so an edit of the given frame reaches the jet. Every production caller passes a frame that it has just made and does not keep.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxisJet.ts#AutoMovieGeometryViewAxisJet.parameter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[parameter.ts](../../../src/internal/surface-frame/engineViewAxisJet/parameter.ts) expresses the derivatives of a moving frame in a root or angle coordinate and keeps the frame's value. The result is null outside the coordinate's domain or where a derivative overflows.

The inputs are the rates of any section frame over the station, a coordinate and the station. The result is the same motion differentiated in that coordinate, by the chain rule alone. It is binary64 calculus of a shape's frame, which Geometry owns, and no kind of axis is named. The derivative readers of [fixed](../../../src/internal/surface-frame/engineViewAxis/fixedAxis.ts), [curved](../../../src/internal/surface-frame/engineViewAxis/minimal.ts) and [jointed](../../../src/internal/surface-frame/engineViewJointedPath/create.ts) axes end with it, which is how `IAutoMovieViewAxis.IAxis.jet` keeps its choice of a coordinate for three unlike paths. The ends of seams ask for the station first, and the given jet is then returned as it is. They ask for a root only where an axis has no rates over the station.

`src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts#builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales` checks a root against its closed form at three sizes. `src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at and IAxis.jet satisfy frame orthonormality, analytic derivative accuracy, and root/angle reparameterization` asks each kind of axis for a root. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without a coordinate the same jet is returned. Otherwise one inverse derivative pair serves all nine components, where a conversion for each component would find it nine times.
- Shape construction: Reviewed, nothing to apply. The frame is unchanged.
- Spatial queries: Reviewed, nothing to apply. The station is given.
- Coupling: Reviewed and applied. The chain rule needs only the slope, its square and the second derivative of the coordinate.
- Numerical decisions: Reviewed and applied. [composeCurvature.ts](../../../src/internal/curve/engineViewParameter/composeCurvature.ts) adds the two terms in binary64 where that is safe. On overflow, cancellation or results below the normal range it forms their exact sum and rounds once.
- Approximation: Reviewed, nothing to fit. The derivatives follow from the coordinate's own law.

No directly differentiated frame has been compared with the result at a pole or inside an angle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The inverse pair belongs to one call. Each caller selects its own coordinate and station, so a kept pair would serve no other read. Nothing depends on an earlier call, so an edit and its undo give the values of a fresh calculation.

- satisfied: true
