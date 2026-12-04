import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadMath } from "@automovie/interface";

export function lifted(
  p: IAutoMovieHumanHeadMath.P2,
  y: number,
  sign: 1 | -1,
): AutoMovieVector3Tuple {
  return [p[0], y, sign * p[1]];
}
