import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadMath,
} from "@automovie/interface";

/** A section point on a side at a height. */
export function humanHeadMathLifted(
  p: IAutoMovieHumanHeadMath.P2,
  y: number,
  sign: 1 | -1,
): AutoMovieVector3Tuple {
  return [p[0], y, sign * p[1]];
}
