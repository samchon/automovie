import type { IAutoMovieHumanHeadMath } from "@automovie/interface";

/** Between two points. */
export function humanHeadMathMix(
  a: IAutoMovieHumanHeadMath.P2,
  b: IAutoMovieHumanHeadMath.P2,
  f: number,
): IAutoMovieHumanHeadMath.P2 {
  return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
}
