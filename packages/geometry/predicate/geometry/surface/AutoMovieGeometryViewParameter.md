# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.at](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [at.ts](../../../src/internal/curve/engineViewParameter/at.ts), maps a station into the signed root coordinate or the angle used by radial and offset curves. Identity passes the station through.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) covers the tolerated endpoint and the farther refusal. Compare both poles with analytic values.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One radical serves a root. An angle needs one asinBinary64 and one radical, or two when the squared half-sine is subnormal. No derivatives, shape or mass are requested.
- Shape construction: This changes the scalar coordinate before any surface evaluation.
- Spatial queries: Use the supplied endpoints directly. There is no spatial search.
- Coupling: The nearer angle endpoint determines which half-angle identity to use, avoiding subtraction of nearly equal normalized ordinates.
- Numerical decisions: Compare the negative gap with the construction tolerance times span or root magnitude. Outside that band outsideParameter throws.
- Approximation: Check each branch by recovering the station, including a point just inside each endpoint. No fitted map is used.

[mapStation](../../../src/internal/curve/engineViewParameter/mapStation.ts) divides separate square roots when the gap ratio loses precision. A nonzero angle can survive even when the squared half-sine rounds to zero.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One scalar evaluation needs only the current map. Changing a pole must immediately change the result and undo must restore it without preparation.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.contains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.contains](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [contains.ts](../../../src/internal/curve/engineViewParameter/contains.ts), decides whether an outline may evaluate the station before a radical or inverse trigonometric operation.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) covers admitted roundoff and outside stations. Require the same boundary decision as at for either root end and both angle ends.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#guarantees O(1) per-call evaluation, boundary tolerances, prepare isolation, and edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: At most two gap comparisons replace evaluation and exception handling. No shape or mass is computed.
- Shape construction: The admissibility bit precedes curve or face construction.
- Spatial queries: This is an interval test on station, with no nearest feature or tie.
- Coupling: Use the same relative scale as at. Root maps have one constrained side and angles two.
- Numerical decisions: Check equality and adjacent binary64 gaps on each side. No orientation sign or approximate sample decides admission.
- Approximation: The declared tolerance applies to input gaps alone. No positional tolerance can admit a farther station.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Read the map directly, with zero retained entries. Shift an endpoint across the station and restore it to compare the two branches.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.inverseJet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.inverseJet](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [inverseJet.ts](../../../src/internal/curve/engineViewParameter/inverseJet.ts), gives the first two derivatives of station in a selected coordinate for a frame jet, including a finite derivative at a singular forward endpoint.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) covers source poles and exterior stations. Compare with differentiated square and half-angle laws.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An identity needs only the pair [1, 0]. One or two radicals suffice otherwise. No mesh or mass enters.
- Shape construction: A derivative pair creates no section.
- Spatial queries: The caller supplies station and limits. No candidates are searched.
- Coupling: For distances a and b the angle slope is sqrt(a) times sqrt(b) and curvature is (b minus a) divided by two. A root has signed curvature two.
- Numerical decisions: Reject a negative distance. Compute the angle roots separately. For an overflowing root distance, [rootDistance](../../../src/internal/curve/engineViewParameter/rootDistance.ts) subtracts quarter-scaled endpoints and doubles the radical.
- Approximation: Compare both derivatives with the inverse law, including the zero slope at a pole. Reciprocal forward jets would divide by zero there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No lookup table is justified by at most two radicals. Check both derivatives after widening an angle interval and restoring its original span.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.jet](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [jet.ts](../../../src/internal/curve/engineViewParameter/jet.ts), differentiates an admitted source parameter for scalar outlines. A singular endpoint has no pair. The reader separately qualifies overflow in regular quotients.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) covers identity, root and angle derivatives. Compare a broad asymmetric interval and a tiny symmetric midpoint with independently scaled expressions.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One parameterJetTerms call supplies both quotients. No repeated evaluation of the source spline, shape or mass is needed.
- Shape construction: Only the station map is differentiated.
- Spatial queries: No search is involved because the mapping branch and station are supplied.
- Coupling: [parameterJetTerms](../../../src/internal/curve/engineViewParameter/parameterJetTerms.ts) divides the root curvature by four times the radical and then by the gap, avoiding its cubed denominator. Outside normal denominator range, divide the gap difference by the larger gap before the smaller one.
- Numerical decisions: When a and b approach 1e200 their product overflows even though the first derivative fits. Separate roots avoid that loss. Equal tiny gaps should give zero curvature.
- Approximation: Compare with analytic first and second derivatives at each scale. A singular endpoint and a regular quotient beyond range require distinct controls.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

readOutlineStation and transferJet consume already formed terms. Count one term evaluation per conversion and compare new and restored endpoints with direct jet calls.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jetRepresentable

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.jetRepresentable](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [jetRepresentable.ts](../../../src/internal/curve/engineViewParameter/jetRepresentable.ts), qualifies both quotients of a regular station map for a consumer that must avoid overflow. A singular endpoint has no quotients to reject.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) needs controls for the endpoint convention, a near-pole overflow and symmetric tiny gaps.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One set of denominators and two scalar quotient checks replace probing a curve. No geometry or mass calculation is used.
- Shape construction: No derivative vector or surface is constructed.
- Spatial queries: Only a supplied station is classified. There is no index.
- Coupling: The first and second denominators come from parameterJetTerms, the same branch used by jet.
- Numerical decisions: A zero denominator cannot justify zero divided by zero. Apply [dividesBinary64](../../../src/internal/curve/engineViewParameter/dividesBinary64.ts) to both quotients from [parameterJetTerms](../../../src/internal/curve/engineViewParameter/parameterJetTerms.ts) so a rounded threshold cannot admit an overflowing result.
- Approximation: Compare the Boolean to independently scaled analytic quotients near both representability boundaries. No interpolated decision applies.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

This direct predicate retains no station. Consumers already holding both quotients inspect those results instead of recomputing them. Restore each edited map and compare with the original classification.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.prepare](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [prepare.ts](../../../src/internal/curve/engineViewParameter/prepare.ts), copies a root or angle declaration for use by independent outline and axis readers. Identity retains an absent map.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) covers a detached copy and invalid angle spans. Compare diagnostic path, input and expected interval in order.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#guarantees O(1) per-call evaluation, boundary tolerances, prepare isolation, and edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: At most one interval difference and one shallow copy. No spline, shape or mass build occurs.
- Shape construction: The map is metadata for subsequent curve construction.
- Spatial queries: The endpoint order is declared and requires no search.
- Coupling: The two angle limits jointly determine a positive representable span. A root needs only its pole and end.
- Numerical decisions: Refuse equal, reversed or overflowing angle endpoints. No determinant is evaluated.
- Approximation: No fit changes the limits. Check exact field preservation including the selected root end.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep the returned copy with its outline. Mutating the declaration must leave that copy unchanged. Reprepare after an edit and compare the restored map with the original.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.station

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.station](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [station.ts](../../../src/internal/curve/engineViewParameter/station.ts), maps a source root or angle back to a physical station for isolated extrema and distance candidates.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) is the round-trip control. Check each endpoint and both sides of the angle midpoint.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One signed square or a half-angle sine and square replace iterative inversion. No shape or mass is built.
- Shape construction: The result is a station rather than a sampled point on the loft.
- Spatial queries: A known monotone branch supplies the inverse. No candidate traversal is required.
- Coupling: Apply the half-angle sine to the span twice to retain tiny displacements. An overflowing root square can still cancel against the pole, so combine half the signed square and half the pole before doubling.
- Numerical decisions: Check bitwise identity for the omitted map and compare top and bottom roots separately. No orientation predicate applies.
- Approximation: Propagate coordinate error through the square or sine law before comparing extrema in station units.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A scalar inverse has no retained coefficients. Translate the declared pole, then undo it and compare against independent direct inversion.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.transferJet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewParameter.transferJet](../../../src/geometry/surface/AutoMovieGeometryViewParameter.ts), through [transferJet.ts](../../../src/internal/curve/engineViewParameter/transferJet.ts), expresses one outline coordinate in another at the same physical station. Parallel axes use this before composing the coordinate polynomial.

[AutoMovieGeometryViewParameter.test.ts](../../../src/geometry/surface/AutoMovieGeometryViewParameter.test.ts) covers equal maps, shared endpoints and unrelated coordinates. Compare finite limits and null results separately.

A shared-angle probe computes the root quotient once, rejects an infinite result and reuses the finite value at the shared pole and in the regular pair.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Equal maps return [1, 0]. Shared angle endpoints reuse each radical once. No mesh or mass work is involved.
- Shape construction: The pair changes derivatives only. No new outline or frame is fitted.
- Spatial queries: Both source and target domains must contain the station. No spatial pruning applies.
- Coupling: Cancel the common root before evaluation. Otherwise form one inverse and one forward jet and combine the first product, curvature and drift once.
- Numerical decisions: The general transfer must preserve a finite derivative when curvature and drift cancel after overflow. [composeCurvature](../../../src/internal/curve/engineViewParameter/composeCurvature.ts) lifts both products to a common integer grid on overflow, tiny results or substantial cancellation, then rounds their sum once. A shared pole needs zero general compositions. The general branch uses at most one exact sum for the supplied derivative pair. Check shared top, shared bottom and opposite root signs.
- Approximation: Compare with directly differentiated compositions, including a finite shared-pole limit where multiplying singular jets would fail.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[transferSharedAngleJet](../../../src/internal/curve/engineViewParameter/transferSharedAngleJet.ts) shares both endpoint radicals and retains no probe state. When separate ratios have extreme exponents it forms a single rational quotient from the rounded roots. No precomputed pair survives a station change. Compare edited maps and undo with independent conversion.

- satisfied: false

