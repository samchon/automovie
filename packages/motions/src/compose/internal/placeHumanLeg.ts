import type {
  IAutoMovieMotionHumanLeg,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanLegGoal } from "./humanLegGoal";

/*
 * A leg whose foot follows a placement.
 * Parameter props: The movement.
 * Returns: The primitive, on the leg's channel.
 */
export function placeHumanLeg(
  props: IAutoMovieMotionHumanLeg.IPlace,
): IAutoMovieMotionHumanPrimitive {
  const limb: "leftLeg" | "rightLeg" = `${props.side}Leg`;
  return {
    channels: [limb],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => ({
      ...posture,
      limbs: {
        ...posture.limbs,
        [limb]: humanLegGoal(
          props.body,
          posture,
          props.side,
          props.placement(posture, seconds),
          props.planted(seconds),
        ),
      },
    }),
  };
}
