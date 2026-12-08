import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  prepareHumanFramePoint,
} from "../../reference-frames/prepareHumanFramePoint";

/**
 * The root's height at which a leg of a span, its hip joint at rest given,
 * stands on an ankle.
 */
export function prepareLeg(
  rest: IAutoMovieVector3,
  span: number,
): (
  root: IAutoMovieVector3,
  yaw: number,
  ankle: IAutoMovieVector3,
) => number {
  return (
    root: IAutoMovieVector3,
    yaw: number,
    ankle: IAutoMovieVector3,
  ): number => {
    const hip: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: root.x, y: 0, z: root.z },
      yaw,
    })(rest);
    const dx: number = hip.x - ankle.x;
    const dz: number = hip.z - ankle.z;
    const vertical: number = Math.sqrt(
      Math.max(0, span * span - dx * dx - dz * dz),
    );
    return ankle.y + vertical - hip.y;
  };
}
