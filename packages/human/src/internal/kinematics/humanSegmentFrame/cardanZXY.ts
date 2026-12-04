import type { AutoMovieMatrix3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

export function cardanZXY(
  r: AutoMovieMatrix3Tuple,
): IAutoMovieHumanSegmentFrame.CardanZXYResult {
  return [
    Math.atan2(-r[0][1], r[1][1]),
    Math.asin(Math.max(-1, Math.min(1, r[2][1]))),
    Math.atan2(-r[2][0], r[2][2]),
  ];
}
