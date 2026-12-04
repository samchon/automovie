import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { scale } from "./scale";

export function mirror(
  frame: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  function s(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [v[0], v[1], -v[2]];
  }
  const [x, y, z]: [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ] = frame.axes;
  return { origin: s(frame.origin), axes: [s(x), s(y), scale(s(z), -1)] };
}
