import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lineHumanShoulder } from "./lineHumanShoulder";

/**
 * The outline of one side of the neck, seen from in front, as one convex line from the acromion through the side neck point up into the neck.
 *
 * The upright shaft meets a parabola through the side neck point. Where that parabola would arrive steeper than
 * the shoulder, the straight shoulder continues above the point to meet it. At the widest convex base the three
 * landmarks are collinear and leave no room for a round. A narrower base inside the parabola through the acromion
 * keeps its power curve, whose slope and curvature vanish at the shaft.
 *
 * ESTIMATE. The three landmarks alone are measured. The two spans share a tangent at the side neck point.
 * The arm continues the lower parabola through `lineHumanShoulder`.
 *
 * @param widths Half breadths over the acromia, at the side neck points and of the neck's own section, in millimetres.
 * @param heights Heights of the same three, in millimetres.
 * @param angle Observed tangent at the side neck in degrees outward from the downward vertical.
 */
export function runHumanNeckMeridian(
  widths: IHumanNeckLevels, heights: IHumanNeckLevels,
  angle?: number,
): {
  /** The widest base of a convex line. */
  readonly most: number;
  /** Half breadth of the base after its limits. */
  readonly base: number;
  /** Slope of the shoulder line at the side neck point against its mean, for `lineHumanShoulder`. */
  readonly turn: number;
  readonly limited?: number;
  readonly at: (height: number) => number;
} {
  const { shoulder, neck }: IHumanNeckLevels = widths;
  const { shoulder: low, base: ridge, neck: high } = heights;
  const whole: number = high - low;
  const upper: number = high - ridge;
  const lower: number = whole - upper;
  const share: number = upper / whole;
  const most: number = neck + (shoulder - neck) * share;
  const base: number = Math.max(neck, Math.min(most, widths.base));
  const width: number = base - neck;
  const span: number = shoulder - base;
  const mean: number = span / lower;
  // A convex upper segment cannot start shallower than its chord.
  // Its tangent also cannot exceed the mean slope below the junction.
  const requested = angle === undefined ? undefined : angle === 90 ? Infinity : AutoMovieGeometryMath.tan(angle * Math.PI / 180);
  const tangent = requested === undefined ? undefined : width === 0 ? 0 : Math.min(mean, Math.max(width / upper, requested));
  // Exponents below two give unbounded curvature at the shaft.
  const power: number | undefined = tangent !== undefined
    ? width > 0 && tangent * upper >= 2 * width ? tangent * upper / width : undefined
    : width > 0 && base < neck + (most - neck) * share
    ? AutoMovieGeometryMath.log((shoulder - neck) / width) / -AutoMovieGeometryMath.log(share)
    : undefined;
  const slope: number = tangent ?? (power ?? 2) * width / upper;
  const turn: number = width > 0 ? Math.min(1, slope * lower / span) : 0;
  // Over the last h millimetres the slope falls linearly from the
  // shoulder slope to zero. Thus width = mean * (upper - h / 2).
  const line: number = tangent ?? mean;
  const round: number = line === 0 || line * upper >= 2 * width ? upper : Math.max(0, 2 * (upper - width / line));
  const bend: number = round === upper ? width / (upper * upper) : round > 0 ? line / (2 * round) : 0;
  return {
    most,
    base,
    turn,
    ...(tangent !== undefined && tangent !== requested && { limited: AutoMovieGeometryMath.atan2(tangent, 1) * 180 / Math.PI }),
    at: (height) => {
      if (height >= high || (base === neck && height >= ridge)) return neck;
      if (height <= ridge) {
        if (height === ridge) return base;
        const rise: number = Math.max(0, height - low) / lower;
        return shoulder + lineHumanShoulder(rise, turn) * (base - shoulder);
      }
      const left: number = high - height;
      if (power !== undefined) return neck + width * AutoMovieGeometryMath.pow(left / upper, power);
      return left >= round ? base - line * (height - ridge) : neck + bend * left * left;
    },
  };
}

interface IHumanNeckLevels {
  readonly shoulder: number;
  readonly base: number;
  readonly neck: number;
}
