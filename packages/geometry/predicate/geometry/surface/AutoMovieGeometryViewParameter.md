# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[at.ts](../../../src/internal/curve/engineViewParameter/at.ts) maps a station to the coordinate in which an outline is interpolated: a signed root from a pole, an angle between two poles, or the station itself. A station past an end by at most half a percent of the span reads as that end. A farther station throws and names the pole or interval.

The inputs are a declared coordinate and a station, and the result is the number that `station` maps back. It is binary64 arithmetic of a curve's parameter, which Geometry owns, and it depends on no outline. `contains` tests the domain without mapping, so an exception marks a broken premise. The support and distance searches of an outline map both ends of their interval with it, after they have admitted the interval. Outlines and moving origins report a foreign station as a finding and read [mapStation.ts](../../../src/internal/curve/engineViewParameter/mapStation.ts), which holds the same law and returns null.

`src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals` maps a root and an angle there and back at three sizes, and requires the exception.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A root needs one square root. An angle needs one or two and one inverse sine. No derivative is computed.
- Shape construction: Reviewed, nothing to apply. The result is one number.
- Spatial queries: Reviewed, nothing to apply. The ends are given.
- Coupling: Reviewed, nothing to solve. One formula gives the coordinate, where a search for it by `station` would take a sine for every trial.
- Numerical decisions: Reviewed and applied. The angle is measured from the nearer end, which avoids losing digits near the far one. When the ratio falls below the normal range, two square roots are divided instead.
- Approximation: Reviewed, nothing to fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One evaluation costs a few operations and depends on the station, so nothing is kept. An edited and restored map gives the same bits.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.contains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[contains.ts](../../../src/internal/curve/engineViewParameter/contains.ts) tells whether `at` admits a station, including its half percent past an end. [findOriginStationFaults.ts](../../../src/internal/solid-construction/findOriginStationFaults.ts) asks it for every section station of a loft on a level or parallel axis, so that a section without a plane becomes a finding before any read. The question names only a parameter and a station.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. At most two comparisons answer. Asking `at` would take a square root or an inverse sine as well.
- Shape construction: Reviewed, nothing to apply.
- Spatial queries: Reviewed, nothing to apply. The interval is given.
- Coupling: Reviewed, nothing to solve.
- Numerical decisions: Reviewed and applied. Both operations subtract the same numbers, scale the tolerance by the same extent and include its limit, so they agree on every station. No exact predicate applies to a declared tolerance.
- Approximation: Reviewed, nothing to fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The answer costs two comparisons, so nothing is kept. A changed limit takes effect at the next call.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.inverseJet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[inverseJet.ts](../../../src/internal/curve/engineViewParameter/inverseJet.ts) gives the first two derivatives of the station in a chosen coordinate. The derivatives of a frame use it to stay finite at a pole. A station past an end has no real root and gives null, even within the tolerance of `at`.

The inputs are a coordinate and a station. The result brings rates over the station into that coordinate, where `jet` leads the other way and has no finite value at a pole. It is binary64 calculus of a curve's parameter, which Geometry owns. The pair names no quantity, so it converts the rates of a frame in `AutoMovieGeometryViewAxisJet.parameter`, those of a roll angle in [rollViewAxis.ts](../../../src/internal/view-loft-inputs/rollViewAxis.ts) and those of another coordinate in `transferJet`. For the station itself it is the constant pair that leaves the rates as they are.

`src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals` compares it with the reciprocal of `jet` for a root and an angle, and with its limit at a pole.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The station itself needs no arithmetic, a root one square root and an angle two.
- Shape construction: Reviewed, nothing to apply. The result is one pair.
- Spatial queries: Reviewed, nothing to apply.
- Coupling: Reviewed, nothing to solve. Both derivatives follow from the two distances to the ends, so no inverse sine is taken to find the coordinate first.
- Numerical decisions: Reviewed and applied. The two roots are taken before their product, which would overflow or underflow first. Near the middle of an angle, [angleGapDifference.ts](../../../src/internal/curve/engineViewParameter/angleGapDifference.ts) restores the digits that subtraction loses.
- Approximation: Reviewed, nothing to fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Two square roots do not justify a kept table. Nothing depends on an earlier call, so an edited and restored map gives the same bits.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[jet.ts](../../../src/internal/curve/engineViewParameter/jet.ts) gives the first two derivatives of the coordinate in the station. At and past an end the derivative has no finite value and the result is null. A quotient that overflows elsewhere is returned as infinite, and `jetRepresentable` or the reader judges it.

`transferJet` calls it to bring an outline's slope from its own coordinate to the station. [evaluateLoftBoundaryEnd.ts](../../../src/internal/part-model/evaluateLoftBoundaryEnd.ts) requests that slope at each end of a seam, for a loft whose level or parallel axis follows an outline with a root or angle parameter. At the pole itself the null becomes the finding that the axis has no finite slope there.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One evaluation of [parameterJetTerms.ts](../../../src/internal/curve/engineViewParameter/parameterJetTerms.ts) serves both quotients, where separate ones would take each root twice.
- Shape construction: Reviewed, nothing to apply.
- Spatial queries: Reviewed, nothing to apply.
- Coupling: Reviewed, nothing to solve. Both quotients share their root.
- Numerical decisions: Reviewed and applied. Factors are divided one after another when their product leaves the normal range. In the middle of an angle the second derivative is exactly zero.
- Approximation: Reviewed, nothing to fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A caller that already holds the terms passes them, so they are not computed again. `transferJet` does so. Nothing is kept between calls.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jetRepresentable

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[jetRepresentable.ts](../../../src/internal/curve/engineViewParameter/jetRepresentable.ts) tells whether both quotients of `jet` fit binary64. An end has no quotients, so it answers true there, and `jet` itself returns null.

The result qualifies `jet`, which returns a quotient that overflows as infinite. It separates a pole, where `jet` is null, from a station beside it whose derivative binary64 cannot hold. The limit is a property of the numbers that Geometry computes with, so the question belongs here. The internal readers need the quotients too, so they form and check them at once. The answer depends on the coordinate and the station alone, for a root and an angle alike.

`src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals` asks it of a root and an angle at three sizes and of a station at the least distance from a pole.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One evaluation of the terms and two divisions answer. No outline is read.
- Shape construction: Reviewed, nothing to apply.
- Spatial queries: Reviewed, nothing to apply.
- Coupling: Reviewed and applied. The terms are the ones that `jet` divides, so the two operations cannot disagree.
- Numerical decisions: Reviewed and applied. The actual quotient is formed and compared, because a rounded limit on the divisor could admit an overflow. A zero divisor is refused.
- Approximation: Reviewed, nothing to fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A caller may pass the terms it holds. Nothing is kept between calls, so an edited and restored map gives the same answer.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepare.ts](../../../src/internal/curve/engineViewParameter/prepare.ts) admits and copies a declared coordinate for the outline that will keep it. An angle whose ends do not increase or whose span overflows is refused with its path, expected form and remedy. [create.ts](../../../src/internal/curve/engineViewOutline/create.ts) calls it for every outline, and [findOriginStationFaults.ts](../../../src/internal/solid-construction/findOriginStationFaults.ts) to skip stations of an invalid parameter.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Two comparisons, one subtraction and one copy suffice. No station is mapped to test the interval.
- Shape construction: Reviewed, nothing to apply.
- Spatial queries: Reviewed, nothing to apply.
- Coupling: Reviewed, nothing to solve. The two ends of an angle meet only in its span.
- Numerical decisions: Reviewed and applied. Two finite ends can have an infinite span, so the difference itself is checked.
- Approximation: Reviewed, nothing to fit. The declared numbers are kept.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The outline keeps the copy and reads it for every station, so an edit of the declaration cannot reach it. An edited declaration needs a new outline.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.station

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[station.ts](../../../src/internal/curve/engineViewParameter/station.ts) maps a coordinate back to its station. The coordinate must come from the interpolated span, so the operation does not check it.

The three searches of `AutoMovieGeometryViewOutline` call it to return their roots, and [findHiddenBends.ts](../../../src/internal/curve/engineViewOutline/findHiddenBends.ts) for the places at which it halves an outline. A loft on a level or parallel axis asks it for the turning points of its origin and draws a ring at each, through [prepareLoftForm.ts](../../../src/internal/section-form/prepareLoftForm.ts) or [meshLoftWithSeam.ts](../../../src/internal/part-model/meshLoftWithSeam.ts). Each turning point is found in the outline's own coordinate, so outlines over the station, a root and an angle all need this map.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One square or one sine gives the station, where a search with `at` would take a root for every trial.
- Shape construction: Reviewed, nothing to apply.
- Spatial queries: Reviewed, nothing to apply. The coordinate names one station.
- Coupling: Reviewed, nothing to solve.
- Numerical decisions: Reviewed and applied. The distance is taken from the nearer end of an angle. A square below the normal range is multiplied in two steps, and a square that overflows is combined with the pole at half scale.
- Approximation: Reviewed, nothing to fit. An error of the coordinate passes to the station by the slope of `inverseJet`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One evaluation costs a few operations and depends on the coordinate, so nothing is kept. An edited and restored map gives the same bits.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.transferJet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[transferJet.ts](../../../src/internal/curve/engineViewParameter/transferJet.ts) gives the first two derivatives of one outline's coordinate in another's at the same station. The result is null outside either domain or where a derivative overflows.

[prepareOriginAxis.ts](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts) calls it once for each distinct coordinate of a level or parallel axis, and once for the height. [evaluateLoftBoundaryEnd.ts](../../../src/internal/part-model/evaluateLoftBoundaryEnd.ts) requests the result at the ends of seams, with the station as the target. Outlines over the station, over a root and over an angle take the same call, for a vertical column and for a loft with tilted parallel planes alike.

A root or an angle as the target follows the same chain rule. `src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals` asks for both, at a shared pole and inside.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Equal coordinates give the identity without a root. Other pairs evaluate each needed root once.
- Shape construction: Reviewed, nothing to apply. The result is one pair.
- Spatial queries: Reviewed, nothing to apply. Two interval checks admit the station.
- Coupling: Reviewed and applied. Coordinates that share a pole also share a factor that is infinite there. It is cancelled in the formula, so the derivative stays finite at the pole.
- Numerical decisions: Reviewed and applied. The chain rule is evaluated in binary64 when its terms are normal and do not cancel. Otherwise [resolveParameterTransfer.ts](../../../src/internal/curve/engineViewParameter/resolveParameterTransfer.ts) forms the quotients in integers and rounds each result at the end. Integers for every station would give the same accuracy at more work.
- Approximation: Reviewed, nothing to fit.

The share of ordinary stations that need integers has not been counted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The pair depends on the station, so nothing is kept from one call to the next. Coordinates are compared by their numbers, so an equal copy also gives the identity. An edited and restored map gives the same bits.

- satisfied: true
