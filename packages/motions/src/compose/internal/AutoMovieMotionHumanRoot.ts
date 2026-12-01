import type { IAutoMovieMotionClock, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPrimitive, IAutoMovieMotionHumanRoot } from "@automovie/interface";

import { HumanFrame } from "../../posture/internal/HumanFrame";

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
export namespace AutoMovieMotionHumanRoot {
  /*
   * A posture displaced in its own floor frame: the root moved along the
   * heading it had, then the heading turned.
   * Parameter posture: The posture.
   * Parameter offset: The displacement.
   * Returns: The displaced posture.
   */
  export function place(
    posture: IAutoMovieMotionHumanPosture,
    offset: IAutoMovieMotionHumanRoot.IOffset,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      root: HumanFrame.point(
        { origin: posture.root, yaw: posture.yaw },
        offset.point,
      ),
      yaw: posture.yaw + offset.yaw,
    };
  }

  /*
   * A share of a displacement: its move and its turn both scaled.
   * Parameter offset: The displacement.
   * Parameter share: The share, 0 for none and 1 for all of it.
   * Returns: The scaled displacement.
   */
  export function scale(
    offset: IAutoMovieMotionHumanRoot.IOffset,
    share: number,
  ): IAutoMovieMotionHumanRoot.IOffset {
    return {
      point: {
        x: offset.point.x * share,
        y: offset.point.y * share,
        z: offset.point.z * share,
      },
      yaw: offset.yaw * share,
    };
  }

  /*
   * The body displaced by an offset that varies with time.
   * Parameter props: The window and the offset.
   * Returns: The primitive, on the root.
   */
  export function travel(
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
      ): IAutoMovieMotionHumanPosture => place(posture, props.offset(seconds)),
    };
  }

  /*
   * The body displaced and brought back: the offset's share rises over one
   * window and falls over another on the clock's envelope, and the root is
   * written from the first instant to the last, so it leaves and rejoins the
   * base without a jump.
   * Parameter clock: The action's clock.
   * Parameter rise: The instants the body starts moving and arrives at.
   * Parameter fall: The instants the body starts returning and is back at.
   * Parameter to: The displacement at its fullest.
   * Returns: The primitive.
   */
  export function excursion(
    clock: IAutoMovieMotionClock,
    rise: readonly [string, string],
    fall: readonly [string, string],
    to: IAutoMovieMotionHumanRoot.IOffset,
  ): IAutoMovieMotionHumanPrimitive {
    return travel({
      from: clock.at(rise[0]),
      to: clock.at(fall[1]),
      offset: (seconds: number): IAutoMovieMotionHumanRoot.IOffset =>
        scale(to, clock.envelope(rise, fall, seconds)),
    });
  }
}
