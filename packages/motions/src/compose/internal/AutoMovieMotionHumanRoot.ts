import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPrimitive, IAutoMovieMotionHumanRoot } from "@automovie/interface";

import { humanFramePoint } from "../../posture/internal/HumanFrame";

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
    root: humanFramePoint(
      { origin: posture.root, yaw: posture.yaw },
      offset.point,
    ),
    yaw: posture.yaw + offset.yaw,
  };
}

/*
 * The body displaced by an offset that varies with time.
 * Parameter props: The window and the offset.
 * Returns: The primitive, on the root.
 */
export function travelHumanRoot(
  props: IAutoMovieMotionHumanRoot.ITravel,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["root"],
    reads: ["root"],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => placeHumanRoot(posture, props.offset(seconds)),
  };
}

