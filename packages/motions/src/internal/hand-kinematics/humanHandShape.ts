import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareHumanHandFingers } from "./prepareHumanHandFingers";

/**
 * A hand shaped by a weight.
 * Parameter props: The hand, the shape, the window and the weight.
 * Returns: The primitive, on the hand's channel.
 */
export function humanHandShape(
  props: IAutoMovieMotionHumanHand.IShape,
): IAutoMovieMotionHumanPrimitive {
  const fingers: ReturnType<typeof prepareHumanHandFingers> =
    prepareHumanHandFingers(props.side, props.shape, props.curl ?? 0);
  const channel: "leftHand" | "rightHand" =
    props.side === "left" ? "leftHand" : "rightHand";
  return {
    channels: [channel],
    reads: [channel],
    start: props.start,
    end: props.end,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const weight: number = Math.min(1, Math.max(0, props.weight(t)));
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      fingers(weight, posture.joints, joints);
      return {
        ...posture,
        joints,
      };
    },
  };
}
