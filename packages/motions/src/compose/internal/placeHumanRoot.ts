import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRoot,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * Root primitives: the whole body moved and turned on the floor, in the
 * performer's own frame (a weight shift to one side, a sink into the knees, a
 * step's advance, a turn toward a partner).
 *
 * The root is the first channel written, so the trunk, the head and the limbs
 * of the same second are placed on the moved body. Planted legs keep their
 * world goals and are solved again on the moved pelvis, which is what bends the
 * knees when the root sinks.
 */

/*
 * A posture displaced in its own floor frame: the root moved along the
 * heading it had, then the heading turned.
 * Parameter posture: The posture.
 * Parameter offset: The displacement.
 * Returns: The displaced posture.
 */
export function placeHumanRoot(
  posture: IAutoMovieMotionHumanPosture,
  offset: IAutoMovieMotionHumanRoot.IOffset,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    root: prepareHumanFramePoint({ origin: posture.root, yaw: posture.yaw })(
      offset.point,
    ),
    yaw: posture.yaw + offset.yaw,
  };
}
