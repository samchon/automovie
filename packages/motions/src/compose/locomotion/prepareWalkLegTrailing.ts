import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import type { IWalkLegLegs } from "./IWalkLegLegs";
import { prepareWalkLegBehind } from "./prepareWalkLegBehind";

/*
 * Prepare how far a leg's thigh trails behind vertical in a pelvis's sagittal
 * plane: the hip-to-ankle line's angle less the knee's.
 * Parameter body: The unchanged body's measured leg lengths.
 * Returns: By the pelvis's heading, degrees, the same trailing-positive degree
 * angle for each actual world-metre hip and ankle.
 */
export function prepareWalkLegTrailing(
  body: IWalkLegLegs,
): (
  yaw: number,
) => (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number {
  const bend: (reach: number) => number = prepareWalkLegBehind(body);
  return (yaw: number) => {
    const forward: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    })({ x: 0, y: 0, z: 1 });
    return (hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number =>
      // The hip-to-ankle line's components and its length (`AutoMovieEngineVector3.distance`
      // is the length of the difference), read without a vector record.
      ((Math.atan2(
        -((ankle.x - hip.x) * forward.x + (ankle.z - hip.z) * forward.z),
        -(ankle.y - hip.y),
      ) -
        bend(AutoMovieEngineVector3.distance(ankle, hip))) *
        180) /
      Math.PI;
  };
}
