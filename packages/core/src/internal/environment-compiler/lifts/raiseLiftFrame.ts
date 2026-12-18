import type { IAutoMovieTransform } from "@automovie/interface";

import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { identity } from "../../rotation/quaternion/identity";

/**
 * A frame from a stop's floor in the lift's own frame.
 *
 * @param height The stop's height, metres.
 * @param frame The frame from the stop.
 */
export function raiseLiftFrame(
  height: number,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  return compose(of({ x: 0, y: height, z: 0 }, identity()), frame);
}
