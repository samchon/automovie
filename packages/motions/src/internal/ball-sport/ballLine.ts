import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";

/**
 * Level axes at a ball: +Z along the line it is sent on, +Y up and +X to the
 * left of the line. The line runs along the performer's heading without a
 * target.
 */
export function ballLine(
  ball: string,
  target: IAutoMovieMotionTarget | undefined,
): IAutoMovieMotionFrameTarget {
  const centre: IAutoMovieMotionFrameTarget = { type: "centre", entity: ball };
  return target === undefined
    ? {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        x: { from: centre },
        y: { from: centre },
        z: { from: centre },
      }
    : {
        type: "proportional",
        of: centre,
        axes: "heading",
        toward: AutoMovieMotionHumanFrame.of({ target }),
      };
}
