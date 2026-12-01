import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameLocal } from "../../posture/internal/humanFrameLocal";
import { HUMAN_TARGET_GRID_HEIGHTS } from "./HUMAN_TARGET_GRID_HEIGHTS";
import { HUMAN_TARGET_GRID_LATERALS } from "./HUMAN_TARGET_GRID_LATERALS";
import { HUMAN_TARGET_GRID_DISTANCES } from "./HUMAN_TARGET_GRID_DISTANCES";
import { humanTargetGridHeight } from "./humanTargetGridHeight";

/*
 * The names of the place a world point falls in, for the acting side: the
 * nearest `Height`, `Lateral` and `Distance` of the body as it stands in the
 * posture.
 * Parameter body: The body.
 * Parameter posture: The root and the heading; the root's own height is not read.
 * Parameter side: The acting hand, which the lateral names mirror by.
 * Parameter point: The point, world metres.
 * Returns: The three names; a tie goes to the name listed first in its union.
 */
export function humanTargetGridNearest(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
): Required<Pick<IAutoMovieMotionHumanTargetGridGrid, "height" | "lateral" | "distance">> {
  const m = body.measure;
  const local: IAutoMovieVector3 = humanFrameLocal(
    {
      origin: { x: posture.root.x, y: 0, z: posture.root.z },
      yaw: posture.yaw,
    },
    point,
  );
  return {
    height: closest(
      HUMAN_TARGET_GRID_HEIGHTS,
      (name: IAutoMovieMotionHumanTargetGrid.Height): number =>
        humanTargetGridHeight(body, name) * m.stature,
      local.y,
    ),
    lateral: closest(
      Object.keys(HUMAN_TARGET_GRID_LATERALS) as IAutoMovieMotionHumanTargetGrid.Lateral[],
      (name: IAutoMovieMotionHumanTargetGrid.Lateral): number =>
        HUMAN_TARGET_GRID_LATERALS[name] * m.shoulderHalfWidth,
      (side === "left" ? 1 : -1) * local.x,
    ),
    distance: closest(
      Object.keys(HUMAN_TARGET_GRID_DISTANCES) as IAutoMovieMotionHumanTargetGrid.Distance[],
      (name: IAutoMovieMotionHumanTargetGrid.Distance): number =>
        HUMAN_TARGET_GRID_DISTANCES[name] * (m.upperArm + m.forearm),
      local.z,
    ),
  };
}

/*
 * The name whose length is nearest to a value; the first listed wins a tie.
 */
function closest<T extends string>(
  names: readonly T[],
  length: (name: T) => number,
  value: number,
): T {
  let best: T = names[0]!;
  for (const name of names)
    if (Math.abs(length(name) - value) < Math.abs(length(best) - value))
      best = name;
  return best;
}
