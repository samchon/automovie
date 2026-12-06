import type { IAutoMovieAngleRange } from "@automovie/interface";

/*
 * The point of `allowed` closest to neutral: neutral itself when the range
 * brackets it, else the nearer bound. This is the swing cone's pull target: the
 * joint's most-retracted reachable articulation on that axis.
 */
export function nearestNeutral(allowed: IAutoMovieAngleRange | null): number {
  return allowed === null
    ? 0
    : allowed.min > 0
      ? allowed.min
      : allowed.max < 0
        ? allowed.max
        : 0;
}
