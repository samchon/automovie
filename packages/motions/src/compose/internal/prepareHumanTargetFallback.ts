import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * A default place on a posture.
 * Parameter body: The body.
 * Parameter place: The default.
 * Returns: The reader of the place, never solid, from the root and the heading
 * the place is ahead of.
 */
export function prepareHumanTargetFallback(
  body: IAutoMovieMotionHumanBody,
  place: IAutoMovieMotionHumanTarget.IDefault,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
) => IAutoMovieMotionHumanTarget.IPlace {
  const m = body.measure;
  const local: IAutoMovieVector3 = {
    x: (place.lateral ?? 0) * m.shoulderHalfWidth,
    y: place.height * m.stature,
    z: place.range * (m.upperArm + m.forearm),
  };
  const normal: (yaw: number) => IAutoMovieVector3 =
    place.facing === "up"
      ? (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 })
      : (yaw: number): IAutoMovieVector3 =>
          prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw })({
            x: 0,
            y: 0,
            z: -1,
          });
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  ): IAutoMovieMotionHumanTarget.IPlace => ({
    point: prepareHumanFramePoint({
      origin: { x: posture.root.x, y: 0, z: posture.root.z },
      yaw: posture.yaw,
    })(local),
    normal: normal(posture.yaw),
    solid: false,
  });
}
