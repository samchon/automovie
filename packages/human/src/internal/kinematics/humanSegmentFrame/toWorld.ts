import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { toWorldDirection } from "./toWorldDirection";
import { add } from "./add";

export function toWorld(
  frame: IAutoMovieHumanSegmentFrame,
  q: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return add(frame.origin, toWorldDirection(frame, q));
}
