import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { toLocalDirection } from "./toLocalDirection";
import { sub } from "./sub";

export function toLocal(
  frame: IAutoMovieHumanSegmentFrame,
  p: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return toLocalDirection(frame, sub(p, frame.origin));
}
