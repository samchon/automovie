import type {
  IAutoMovieMotionFrameTargetAimed,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { sightTarget } from "./sightTarget";

/**
 * Name the line of aim from a link of the body to its target, +Y along it, +Z
 * up and +X to the performer's right.
 */
export function sightLine(
  link: IAutoMovieMotionFrameTargetLink["link"],
  target: IAutoMovieMotionTarget | undefined,
): IAutoMovieMotionFrameTargetAimed {
  return {
    type: "aimed",
    at: { type: "link", link },
    toward: sightTarget(link, target),
    roll: {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    },
  };
}
