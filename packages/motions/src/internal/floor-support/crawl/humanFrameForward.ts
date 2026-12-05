import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";

/**
 * The unit vector a heading faces along the floor, world.
 * Parameter yaw: Degrees about +Y.
 * Returns: `(sin yaw, 0, cos yaw)`.
 */
export function humanFrameForward(yaw: number): IAutoMovieVector3 {
  return prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw })({
    x: 0,
    y: 0,
    z: 1,
  });
}
