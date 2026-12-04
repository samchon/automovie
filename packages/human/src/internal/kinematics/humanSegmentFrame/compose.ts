import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { toWorld } from "./toWorld";
import { toWorldDirection } from "./toWorldDirection";

export function compose(
  parent: IAutoMovieHumanSegmentFrame,
  child: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  return {
    origin: toWorld(parent, child.origin),
    axes: [
      toWorldDirection(parent, child.axes[0]),
      toWorldDirection(parent, child.axes[1]),
      toWorldDirection(parent, child.axes[2]),
    ],
  };
}
