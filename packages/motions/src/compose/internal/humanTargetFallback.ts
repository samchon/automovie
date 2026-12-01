import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
} from "@automovie/interface";

import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * A default place on a posture.
 * Parameter body: The body.
 * Parameter posture: The root and the heading the place is ahead of.
 * Parameter place: The default.
 * Returns: The place; never solid.
 */
export function humanTargetFallback(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  place: IAutoMovieMotionHumanTarget.IDefault,
): IAutoMovieMotionHumanTarget.IPlace {
  const m = body.measure;
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { x: posture.root.x, y: 0, z: posture.root.z },
    yaw: posture.yaw,
  };
  return {
    point: humanFramePoint(frame, {
      x: (place.lateral ?? 0) * m.shoulderHalfWidth,
      y: place.height * m.stature,
      z: place.range * (m.upperArm + m.forearm),
    }),
    normal:
      place.facing === "up"
        ? { x: 0, y: 1, z: 0 }
        : humanFramePoint(
            { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
            { x: 0, y: 0, z: -1 },
          ),
    solid: false,
  };
}
