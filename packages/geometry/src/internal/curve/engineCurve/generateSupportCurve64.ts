import {
  type AutoMovieVector3Tuple,
  type IAutoMovieCurveMath64,
  type IAutoMovieGenerateSupportCurve64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import {
  hypotBinary64,
  writeSineCosine,
} from "../../binary64/binary64Operations";
import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import type { ISectionPlace } from "../../loft/ISectionPlace";
import { placeSectionPoint } from "../../loft/placeSectionPoint";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import * as spansModule from "../engineCurveMath64/spans";
import { overflowsCurveVectors } from "../overflowsCurveVectors";
import { boundSupportRadius } from "./boundSupportRadius";

/**
 * Approximate a convex Fourier support function as a closed planar Bézier curve.
 *
 * Takes harmonic pairs in millimetres, the zeroth with positive cosine and zero
 * sine, over a stated number of equal spans or the fewest that keep a stated
 * distance. The point is `h` along the normal plus `h'` along the tangent.
 * Throws for invalid input, unresolved positive curvature radius, overflow or a
 * distance below the rounding of the controls.
 */
export function generateSupportCurve64(
  props: IAutoMovieGenerateSupportCurve64.IProps,
): IAutoMovieGenerateSupportCurve64.IResult {
  if (
    props.harmonics.length === 0 ||
    (typeof props.spans === "number"
      ? props.spans < 3 || !Number.isSafeInteger(props.spans)
      : props.spans.deviation <= 0)
  )
    throw new Error(
      "Millimetre support harmonics and at least three whole spans or a positive deviation required",
    );
  const coefficients: IAutoMovieGenerateSupportCurve64.IHarmonic[] = [];
  for (const pair of props.harmonics) {
    coefficients.push({ cosine: pair.cosine, sine: pair.sine });
  }
  if (
    coefficients[0]!.sine !== 0 ||
    coefficients[0]!.cosine <= 0
  )
    throw new Error(
      "Support needs a positive zeroth cosine and zero zeroth sine",
    );

  // Normalize harmonics by an exact binary64 power of two before evaluating
  // high-order majorants and curvature bounds so extreme representable scales
  // (e.g. r0 = 1e304) do not spuriously overflow intermediate terms before width^4.
  let maxCoeff: number = coefficients[0]!.cosine;
  for (let n: number = 1; n < coefficients.length; ++n) {
    const cAbs: number = Math.abs(coefficients[n]!.cosine);
    const sAbs: number = Math.abs(coefficients[n]!.sine);
    if (cAbs > maxCoeff) maxCoeff = cAbs;
    if (sAbs > maxCoeff) maxCoeff = sAbs;
  }
  const scaleExp: number =
    maxCoeff > 0 && maxCoeff < Infinity
      ? Math.max(
          -1000,
          Math.min(1000, decomposeFiniteBinary64(maxCoeff).exponent + 52),
        )
      : 0;
  const invScale: number = powerOfTwo(-scaleExp);
  const scale: number = powerOfTwo(scaleExp);
  const scaledCoeffs: readonly IAutoMovieGenerateSupportCurve64.IHarmonic[] =
    scaleExp === 0
      ? coefficients
      : coefficients.map((pair) => ({
          cosine: pair.cosine * invScale,
          sine: pair.sine * invScale,
        }));

  const perimeter: number = 2 * Math.PI * coefficients[0]!.cosine;
  // Bound of the scaled curve's fourth derivative by the normal angle.
  let scaledFourth: number = scaledCoeffs[0]!.cosine;
  for (let n: number = 2; n < scaledCoeffs.length; ++n) {
    const amplitude: number = hypotBinary64(
      scaledCoeffs[n]!.cosine,
      scaledCoeffs[n]!.sine,
    );
    // In complex coordinates X=(h+i*h')*exp(i*theta), the two frequencies
    // contributed by harmonic n are n+1 and 1-n. Translation (n=1) vanishes.
    // Whole numbers keep every bit of their fourth powers up to n of 9740.
    const over: number = n + 1;
    const under: number = n - 1;
    const over2: number = over * over;
    const under2: number = under * under;
    const majorantFactor: number =
      (under * (over2 * over2) + over * (under2 * under2)) / 2;
    scaledFourth += amplitude * majorantFactor;
  }
  let spanCount: number;
  if (typeof props.spans === "number") spanCount = props.spans;
  else {
    const deviation: number = props.spans.deviation;
    spanCount = Math.max(
      3,
      Math.ceil(
        2 *
          Math.PI *
          Math.sqrt(
            Math.sqrt(
              (Math.SQRT2 / 384) * (scaledFourth / (deviation * invScale)),
            ),
          ),
      ),
    );
    // The roots round, so their count can miss the fewest spans by one.
    if (remainder(spanCount) > deviation) ++spanCount;
    else if (spanCount > 3 && remainder(spanCount - 1) <= deviation)
      --spanCount;
  }
  if (
    !Number.isSafeInteger(spanCount) ||
    spanCount < 3 ||
    spanCount > 0xffff_ffff
  )
    throw new Error("Support curve qualifications must remain finite");
  const width: number = (2 * Math.PI) / spanCount;
  const error: number = remainder(spanCount);
  // Detects overflow of this code's own qualification sums, not an invalid
  // input.
  if (perimeter === Infinity || error === Infinity)
    throw new Error("Support curve qualifications must remain finite");
  const lower: number = boundSupportRadius(scaledCoeffs) * scale;
  if (lower <= 0 || lower === Infinity)
    throw new Error("Support curve qualifications must remain finite");
  const place: ISectionPlace = props.frame ?? {
    origin: [0, 0, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  };
  if (typeof props.spans !== "number") {
    // Largest coordinates that a harmonic adds to a point and to its handle.
    let reach: number = 0;
    for (let n: number = 0; n < scaledCoeffs.length; ++n)
      reach +=
        hypotBinary64(scaledCoeffs[n]!.cosine, scaledCoeffs[n]!.sine) *
        (1 + n + ((1 + n * n) * width) / 3);
    const rounding: number = roundingBound(
      scaledCoeffs.length + 64,
      reach * scale +
        hypotBinary64(place.origin[0], place.origin[1], place.origin[2]),
    );
    // The Hermite remainder itself is at most the estimate over the square
    // root of 2, which leaves this share of the deviation to the controls.
    if (rounding > (1 - Math.SQRT1_2) * props.spans.deviation)
      throw new Error(
        "Support curve deviation lies below the rounding of its controls",
      );
  }
  const tangentPlace: ISectionPlace = {
    origin: [0, 0, 0],
    u: place.u,
    v: place.v,
  };
  // All harmonic angles n * width * i fall on the same spanCount-point ring:
  // width * ((n * i) mod spanCount). Compute sin/cos once per grid point.
  const ringTrig: Float64Array = new Float64Array(2 * spanCount);
  for (let k: number = 0; k < spanCount; ++k)
    writeSineCosine(width * k, ringTrig, 2 * k);

  const points: AutoMovieVector3Tuple[] = new Array(spanCount);
  const tangents: AutoMovieVector3Tuple[] = new Array(spanCount);
  const h0: number = scaledCoeffs[0]!.cosine;
  const harmonicCount: number = scaledCoeffs.length;
  for (let i: number = 0; i < spanCount; ++i) {
    const s: number = ringTrig[2 * i]!;
    const c: number = ringTrig[2 * i + 1]!;
    let h: number = h0;
    let derivative: number = 0;
    let radius: number = h0;
    let idx: number = i;
    for (let n: number = 1; n < harmonicCount; ++n) {
      const sine: number = ringTrig[2 * idx]!;
      const cosine: number = ringTrig[2 * idx + 1]!;
      idx += i;
      if (idx >= spanCount) idx -= spanCount;
      const coeff = scaledCoeffs[n]!;
      const value: number = coeff.cosine * cosine + coeff.sine * sine;
      h += value;
      derivative += n * (-coeff.cosine * sine + coeff.sine * cosine);
      radius += (1 - n * n) * value;
      // Detects overflow of this code's own Fourier sums, not an invalid
      // input, before opposite infinities can meet.
      if (
        AutoMovieGeometryMath.overflowsBinary64(h) ||
        AutoMovieGeometryMath.overflowsBinary64(derivative) ||
        AutoMovieGeometryMath.overflowsBinary64(radius)
      )
        throw new Error("Support curve controls must remain finite");
    }
    const uh: number = h * scale;
    const ud: number = derivative * scale;
    const ur: number = radius * scale;
    if (
      AutoMovieGeometryMath.overflowsBinary64(uh) ||
      AutoMovieGeometryMath.overflowsBinary64(ud) ||
      AutoMovieGeometryMath.overflowsBinary64(ur)
    )
      throw new Error("Support curve controls must remain finite");
    points[i] = placeSectionPoint(place, uh * c - ud * s, uh * s + ud * c);
    tangents[i] = placeSectionPoint(tangentPlace, -ur * s, ur * c);
  }
  const spans: IAutoMovieCurveMath64.Span[] = spansModule.spans(
    points,
    tangents,
    new Array<number>(spanCount).fill(width / 3),
  );
  // Detects overflow of this code's own placement and handle arithmetic, not an
  // invalid input.
  if (spans.some(overflowsCurveVectors))
    throw new Error("Support curve controls must remain finite");
  // The last width takes what rounding leaves, so the widths sum to one turn.
  const phaseIntervals: number[] = new Array<number>(spanCount);
  let phase: number = 0;
  for (let i: number = 0; i < spanCount - 1; ++i) {
    phaseIntervals[i] = 1 / spanCount;
    phase += 1 / spanCount;
  }
  phaseIntervals[spanCount - 1] = 1 - phase;
  return {
    curve: {
      type: "cubicBezier",
      name: props.name,
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals,
      spans,
    },
    analyticPerimeter: perimeter,
    minimumRadiusLowerEstimate: lower,
    approximationErrorEstimate: error,
  };

  /** Hermite remainder of a number of equal spans, millimetres. */
  function remainder(count: number): number {
    const angle: number = (2 * Math.PI) / count;
    const square: number = angle * angle;
    return (
      scaledFourth * ((Math.SQRT2 * (square * square)) / 384) * scale
    );
  }
}
