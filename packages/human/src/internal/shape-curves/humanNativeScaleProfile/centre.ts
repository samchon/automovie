import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";

import type { IJet } from "./IJet";

type ICentre = AutoMovieHumanNativeScaleProfile.ICentre;

export function centre(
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
      AutoMovieEngineNaturalSpline.create(knots, values),
  );
  const [first, last]: [number, number] = [knots[0]!, knots.at(-1)!];
  function read(k: 0 | 1, station: number): [number, number, number] {
    const end: number | null =
      station < first ? first : station > last ? last : null;
    if (end === null) return AutoMovieEngineNaturalSpline.read(splines[k]!, station);
    const [value, slope]: [number, number, number] =
      AutoMovieEngineNaturalSpline.read(splines[k]!, end);
    return [value + slope * (station - end), slope, 0];
  }
  return {
    jet: (station: number): IJet => {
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
