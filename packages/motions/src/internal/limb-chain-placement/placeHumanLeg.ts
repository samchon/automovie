import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanLeg,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../pool-transitions/prepareLiveHumanLegGoal";

/**
 * A leg whose foot follows a placement.
 * Parameter props: The movement.
 * Returns: The primitive, on the leg's channel.
 */
export function placeHumanLeg(
  props: IAutoMovieMotionHumanLeg.IPlace,
): IAutoMovieMotionHumanPrimitive {
  const left: boolean = props.side === "left";
  const goal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    props.body,
    props.side,
  );
  return {
    channels: [left ? "leftLeg" : "rightLeg"],
    start: props.start,
    end: props.end,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const leg: IAutoMovieHumanLimbGoal = goal(
        posture,
        props.placement(posture, t),
        props.planted(t),
      );
      return {
        ...posture,
        limbs: left
          ? { ...posture.limbs, leftLeg: leg }
          : { ...posture.limbs, rightLeg: leg },
      };
    },
  };
}
