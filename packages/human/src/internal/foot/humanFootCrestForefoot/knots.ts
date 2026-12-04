import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame } from "@automovie/interface";

import { KNOTS } from "./types/KNOTS";

export function knots(
  frame: IAutoMovieHumanFootFrame.IFrame,
): AutoMovieVector3Tuple[] {
  return KNOTS.map(
    (q: readonly [number, number, number]): AutoMovieVector3Tuple =>
      frame.at(q[0], q[1], q[2] * frame.L),
  );
}
