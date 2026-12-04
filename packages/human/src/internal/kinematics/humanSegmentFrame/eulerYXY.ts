import type { AutoMovieMatrix3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

export function eulerYXY(
  r: AutoMovieMatrix3Tuple,
): IAutoMovieHumanSegmentFrame.EulerYXYResult {
  return [
    Math.atan2(-r[0][1], -r[2][1]),
    -Math.acos(Math.max(-1, Math.min(1, r[1][1]))),
    Math.atan2(-r[1][0], r[1][2]),
  ];
}
