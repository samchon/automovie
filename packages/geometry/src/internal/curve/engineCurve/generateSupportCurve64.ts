import {
  type AutoMovieCubicBezierControls3,
  type AutoMovieVector3Tuple,
  type IAutoMovieGenerateSupportCurve64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import {
  hypotBinary64,
  writeSineCosine,
} from "../../binary64/binary64Operations";
import type { ISectionPlace } from "../../loft/ISectionPlace";
import { placeSectionPoint } from "../../loft/placeSectionPoint";
import { boundSupportRadius } from "./boundSupportRadius";

/**
 * Approximate a convex Fourier support function as a closed planar Bézier curve.
 *
 * Takes harmonic pairs in millimetres, the zeroth with positive cosine and zero
 * sine, over a stated number of equal spans or the fewest that keep a stated
 * distance. The point is `h`
 * along the normal plus `h'` along the tangent. Throws for invalid input,
 * unresolved positive curvature radius or overflow.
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

  const perimeter: number = 2 * Math.PI * coefficients[0]!.cosine;
  // Bound of the curve's fourth derivative by the normal angle.
  let fourth: number = coefficients[0]!.cosine;
  for (let n: number = 2; n < coefficients.length; ++n) {
    const amplitude: number = hypotBinary64(
      coefficients[n]!.cosine,
      coefficients[n]!.sine,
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
    fourth += amplitude * majorantFactor;
  }
  const spanCount: number =
    typeof props.spans === "number"
      ? props.spans
      : Math.max(
          3,
          Math.ceil(
            2 *
              Math.PI *
              Math.sqrt(
                Math.sqrt((Math.SQRT2 / 384) * (fourth / props.spans.deviation)),
              ),
          ),
        );
  const width: number = (2 * Math.PI) / spanCount;
  const width2: number = width * width;
  const error: number = fourth * ((Math.SQRT2 * (width2 * width2)) / 384);
  // Detects overflow of this code's own qualification sums, not an invalid
  // input.
  if (perimeter === Infinity || error === Infinity)
    throw new Error("Support curve qualifications must remain finite");
  const lower: number = boundSupportRadius(coefficients);
  const place: ISectionPlace = props.frame ?? {
    origin: [0, 0, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  };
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

  const points: Readonly<AutoMovieVector3Tuple>[] = new Array(spanCount);
  const tangents: Readonly<AutoMovieVector3Tuple>[] = new Array(spanCount);
  const h0: number = coefficients[0]!.cosine;
  const harmonicCount: number = coefficients.length;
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
      const coeff = coefficients[n]!;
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
    points[i] = placeSectionPoint(
      place,
      h * c - derivative * s,
      h * s + derivative * c,
    );
    tangents[i] = placeSectionPoint(tangentPlace, -radius * s, radius * c);
  }
  const handleScale: number = width / 3;
  const spans: AutoMovieCubicBezierControls3[] = new Array(spanCount);
  for (let i: number = 0; i < spanCount; ++i) {
    const a: Readonly<AutoMovieVector3Tuple> = points[i]!;
    const next: number = i + 1 === spanCount ? 0 : i + 1;
    const b: Readonly<AutoMovieVector3Tuple> = points[next]!;
    const da: Readonly<AutoMovieVector3Tuple> = tangents[i]!;
    const db: Readonly<AutoMovieVector3Tuple> = tangents[next]!;
    const controls: AutoMovieCubicBezierControls3 = [
      a,
      [
        a[0] + handleScale * da[0],
        a[1] + handleScale * da[1],
        a[2] + handleScale * da[2],
      ],
      [
        b[0] - handleScale * db[0],
        b[1] - handleScale * db[1],
        b[2] - handleScale * db[2],
      ],
      b,
    ];
    // Detects overflow of this code's own handle arithmetic, not an invalid
    // input.
    if (
      controls.some((point: Readonly<AutoMovieVector3Tuple>): boolean =>
        point.some(AutoMovieGeometryMath.overflowsBinary64),
      )
    )
      throw new Error("Support curve controls must remain finite");
    spans[i] = controls;
  }
  return {
    curve: {
      type: "cubicBezier",
      name: props.name,
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: Array.from(
        { length: spanCount },
        (): number => 1 / spanCount,
      ),
      spans,
    },
    analyticPerimeter: perimeter,
    minimumRadiusLowerEstimate: lower,
    approximationErrorEstimate: error,
  };
}
