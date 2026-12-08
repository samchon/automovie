import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { humanSegmentFrameToWorld } from "./humanSegmentFrameToWorld";
import { humanSegmentFrameToWorldDirection } from "./humanSegmentFrameToWorldDirection";

/** `child`, written in `parent`'s frame, placed in the figure's frame: the rigid transform `parent o child`. */
export function humanSegmentFrameCompose(
  parent: IAutoMovieHumanSegmentFrame,
  child: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame {
  return {
    origin: humanSegmentFrameToWorld(parent, child.origin),
    axes: [
      humanSegmentFrameToWorldDirection(parent, child.axes[0]),
      humanSegmentFrameToWorldDirection(parent, child.axes[1]),
      humanSegmentFrameToWorldDirection(parent, child.axes[2]),
    ],
  };
}
