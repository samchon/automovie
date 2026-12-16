import type { IAutoMovieHumanHandStar } from "@automovie/interface";

/** Polar sample of one projected harmonic section, in millimetres. */
export function humanHandStarSample(
  v: readonly number[],
  theta: number,
): IAutoMovieHumanHandStar.StarPointResult {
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
