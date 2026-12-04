import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { dot } from "./dot";

export function toLocalDirection(
  frame: IAutoMovieHumanSegmentFrame,
  d: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    dot(frame.axes[0], d),
    dot(frame.axes[1], d),
    dot(frame.axes[2], d),
  ];
}
