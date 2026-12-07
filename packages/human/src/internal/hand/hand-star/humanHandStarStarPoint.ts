import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type {
  IAutoMovieHumanHandStar,
  IAutoMovieHumanHandStarField,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/** A star's `[b, c]` at a station and polar angle, held past its ends. */
export function humanHandStarStarPoint(
  field: IAutoMovieHumanHandStarField,
  a: number,
  theta: number,
): IAutoMovieHumanHandStar.StarPointResult {
  const held: number = Math.min(
    field.stations[field.stations.length - 1]!,
    Math.max(field.stations[0]!, a),
  );
  const v: number[] = field.splines.map(
    (s: IAutoMovieNaturalCubicSpline): number =>
      AutoMovieEngineNaturalSpline.evaluate(s, held),
  );
  let r: number = v[4]!;
  for (let k: number = 1; 4 + 2 * k < v.length; k++)
    r +=
      v[3 + 2 * k]! * Math.cos(k * theta) +
      v[4 + 2 * k]! * Math.sin(k * theta);
  return [
    v[0]! + v[2]! * r * Math.cos(theta),
    v[1]! + v[3]! * r * Math.sin(theta),
  ];
}
