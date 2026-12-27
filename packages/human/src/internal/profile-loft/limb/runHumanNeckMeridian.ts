import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lineHumanShoulder } from "./lineHumanShoulder";

/**
 * The outline of one side of the neck, seen from in front, as one convex line from the acromion through the side neck point up into the neck.
 *
 * With `v` the way down from the neck's own section as a share of the way to the acromion, `neck + (shoulder - neck) * v^k` passes through
 * all three points for one `k`. It leaves the neck without a slope and turns no way back where `k` is one at least, so a base is no wider
 * than the straight line from the acromion to the neck. Under the side neck point the parabola of `lineHumanShoulder` with the same
 * tangent stands for the power, for the arm carries that line on.
 *
 * ESTIMATE: no survey prints the outline between the three points. It is the simplest line without a corner or a second bend.
 *
 * @param widths Half breadths over the acromia, at the side neck points and of the neck's own section, in millimetres.
 * @param heights Heights of the same three, in millimetres.
 */
export function runHumanNeckMeridian(
  widths: IHumanNeckLevels, heights: IHumanNeckLevels,
): {
  /** The widest base of a convex line. */
  readonly most: number;
  /** Half breadth of the base after its limits. */
  readonly base: number;
  /** Slope of the shoulder line at the side neck point against its mean, for `lineHumanShoulder`. */
  readonly turn: number;
  readonly at: (height: number) => number;
} {
  const { shoulder, neck }: IHumanNeckLevels = widths;
  const whole: number = heights.neck - heights.shoulder;
  const upper: number = heights.neck - heights.base;
  const share: number = upper / whole;
  const most: number = neck + (shoulder - neck) * share;
  const base: number = Math.max(neck, Math.min(most, widths.base));
  const power: number = base > neck
    ? AutoMovieGeometryMath.log((shoulder - neck) / (base - neck)) / -AutoMovieGeometryMath.log(share)
    : Infinity;
  // The mean runs over the shoulder alone, and the line of the neck ends on it with `power * (base - neck) / upper`.
  const turn: number = base > neck
    ? Math.min(1, power * (base - neck) / upper * (whole - upper) / (shoulder - base))
    : 0;
  return {
    most,
    base,
    turn,
    at: (height) => {
      if (height >= heights.neck || (base === neck && height >= heights.base)) return neck;
      if (height >= heights.base)
        return neck + (base - neck) * AutoMovieGeometryMath.pow((heights.neck - height) / upper, power);
      const rise: number = Math.max(0, height - heights.shoulder) / (whole - upper);
      return shoulder + lineHumanShoulder(rise, turn) * (base - shoulder);
    },
  };
}

interface IHumanNeckLevels {
  readonly shoulder: number;
  readonly base: number;
  readonly neck: number;
}
