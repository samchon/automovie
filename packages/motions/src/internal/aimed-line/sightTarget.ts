import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { strikeTarget } from "../striking-actions/strikeTarget";

/**
 * Name what a weapon is aimed at: the target, or a point 10 m ahead on the
 * heading, level with the link it is sighted from, when there is none.
 */
export function sightTarget(
  link: IAutoMovieMotionFrameTargetLink["link"],
  target: IAutoMovieMotionTarget | undefined,
): IAutoMovieMotionFrameTarget {
  if (target !== undefined) return strikeTarget(target);
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    y: { from: { type: "link", link } },
    z: { metres: 10 },
  };
}
