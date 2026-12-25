import {
  type AutoMovieCubicBezierControls3,
  type AutoMovieVector3Tuple,
  type IAutoMovieGenerateSupportCurve64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import {
  cosBinary64,
  hypotBinary64,
  powBinary64,
  sinBinary64,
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
      : !Number.isFinite(props.spans.deviation) || props.spans.deviation <= 0)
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
    !Number.isFinite(coefficients[0]!.cosine) ||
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
    const majorantFactor: number =
      (Math.abs(1 - n) * powBinary64(n + 1, 4) +
        (n +
        1) * powBinary64(Math.abs(1 - n), 4)) /
        2;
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
  const error: number = fourth * ((Math.SQRT2 * powBinary64(width, 4)) / 384);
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
  const points: Readonly<AutoMovieVector3Tuple>[] = [];
  const tangents: Readonly<AutoMovieVector3Tuple>[] = [];
  for (let i: number = 0; i < spanCount; ++i) {
    const angle: number = width * i;
    let h: number = coefficients[0]!.cosine;
    let derivative: number = 0;
    let radius: number = h;
    for (let n: number = 1; n < coefficients.length; ++n) {
      const c: number = cosBinary64(n * angle);
      const s: number = sinBinary64(n * angle);
      const value: number =
        coefficients[n]!.cosine * c + coefficients[n]!.sine * s;
      h += value;
      derivative +=
        n * (-coefficients[n]!.cosine * s + coefficients[n]!.sine * c);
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
    const c: number = cosBinary64(angle);
    const s: number = sinBinary64(angle);
    points.push(
      placeSectionPoint(place, h * c - derivative * s, h * s + derivative * c),
    );
    tangents.push(
      placeSectionPoint(
        { ...place, origin: [0, 0, 0] },
        -radius * s,
        radius * c,
      ),
    );
  }
  const handleScale: number = width / 3;
  const spans: AutoMovieCubicBezierControls3[] = points.map(
    (
      a: Readonly<AutoMovieVector3Tuple>,
      i: number,
    ): AutoMovieCubicBezierControls3 => {
      const next: number = (i + 1) % spanCount;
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
      return controls;
    },
  );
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
