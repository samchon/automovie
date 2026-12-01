import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanHandFingers } from "./humanHandFingers";

/*
 * A hand shaped by a weight.
 * Parameter props: The hand, the shape, the window and the weight.
 * Returns: The primitive, on the hand's channel.
 */
export function humanHandShape(
  props: IAutoMovieMotionHumanHand.IShape,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: [`${props.side}Hand`],
    reads: [`${props.side}Hand`],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      const weight: number = Math.min(1, Math.max(0, props.weight(seconds)));
      return {
        ...posture,
        joints: {
          ...posture.joints,
          ...humanHandFingers(
            props.side,
            props.shape,
            props.curl ?? 0,
            weight,
            posture.joints,
          ),
        },
      };
    },
  };
}
