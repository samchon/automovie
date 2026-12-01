import type {
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { humanTrunkPosePivot } from "./humanTrunkPosePivot";
import { humanTrunkPoseSettle } from "./humanTrunkPoseSettle";

/*
 * The body swayed over its feet: tilted about the hips, the hips carried over
 * the floor, and the root lowered until both planted legs reach their feet.
 * This is the lean of a body that keeps its feet where they are (a recoil, a
 * push taken, a weight shift).
 * Parameter props: The window, the tilt, the travel and the legs.
 * Returns: The primitive, on the root and the trunk.
 */
export function humanTrunkPoseSway(
  props: IAutoMovieMotionHumanLean.ISway,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["root", "trunk"],
    reads: ["root", "trunk", "leftLeg", "rightLeg"],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      _before?: IAutoMovieMotionHumanPrimitive.Reader,
      resolution?: IAutoMoviePoseResolution.ISource,
    ): IAutoMovieMotionHumanPosture =>
      humanTrunkPoseSettle(
        props.body,
        humanTrunkPosePivot(props.body, posture, props.angles(seconds)),
        props.shift?.(seconds),
        props.legs?.(seconds),
        resolution,
      ),
  };
}
