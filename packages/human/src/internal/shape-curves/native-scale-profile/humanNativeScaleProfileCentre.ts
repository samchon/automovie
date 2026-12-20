import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";

/**
 * The natural cubic through a centre line's knot samples, continued past its first and last knot along its end tangent.
 *
 * @param knots Material stations in mm, strictly increasing, at least two.
 * @param u The centre's chart u at each knot, mm.
 * @param v The centre's chart v at each knot, mm.
 */
export function humanNativeScaleProfileCentre(
  knots: readonly number[],
  u: readonly number[],
  v: readonly number[],
): ICentre {
  if (
    knots.length < 2 ||
    u.length !== knots.length ||
    v.length !== knots.length ||
    !knots.every((s: number, k: number): boolean => k === 0 || s > knots[k - 1]!)
  )
    throw new Error(
      "scaling centre line needs at least two increasing knots with one u and v each",
    );
  const splines: IAutoMovieNaturalCubicSpline[] = [u, v].map(
    (values: readonly number[]): IAutoMovieNaturalCubicSpline =>
      AutoMovieGeometryNaturalSpline.create(knots, values),
  );
  const [first, last]: [number, number] = [knots[0]!, knots.at(-1)!];
  function read(k: 0 | 1, station: number): [number, number, number] {
    const end: number | null =
      station < first ? first : station > last ? last : null;
    if (end === null)
      return AutoMovieGeometryNaturalSpline.read(splines[k]!, station);
    const [value, slope]: [number, number, number] =
      AutoMovieGeometryNaturalSpline.read(splines[k]!, end);
    return [value + slope * (station - end), slope, 0];
  }
  return {
    jet: (station: number): AutoMovieHumanNativeScaleProfile.IJet => {
      const a: [number, number, number] = read(0, station);
      const b: [number, number, number] = read(1, station);
      return {
        value: [a[0], b[0]],
        first: [a[1], b[1]],
        second: [a[2], b[2]],
      };
    },
    breaks: [...knots],
  };
}

type ICentre = AutoMovieHumanNativeScaleProfile.ICentre;
