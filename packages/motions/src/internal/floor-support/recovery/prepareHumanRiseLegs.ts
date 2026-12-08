import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRise,
} from "@automovie/interface";

import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../pool-transitions/prepareLiveHumanLegGoal";
import { prepareHumanRiseFoot } from "./prepareHumanRiseFoot";

/**
 * The legs of a rise: each foot's goal on its raised placement, planted, with
 * the toes bent back flat on the floor.
 * Parameter props: The body, the flat stance, the window in seconds since the
 * action's start and the heels' raise in degrees at a second.
 * Returns: One primitive per leg.
 */
export function prepareHumanRiseLegs(
  props: IAutoMovieMotionHumanRise.ILegsProps,
): IAutoMovieMotionHumanPrimitive[] {
  const leftFoot: (degrees: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanRiseFoot(props.body, "left", props.stance.left);
  const rightFoot: (degrees: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanRiseFoot(props.body, "right", props.stance.right);
  const leftGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    props.body,
    "left",
  );
  const rightGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    props.body,
    "right",
  );
  return [
    {
      channels: ["leftLeg"],
      reads: ["root", "leftLeg"],
      start: props.start,
      end: props.end,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const degrees: number = props.degrees(t);
        return {
          ...posture,
          joints: { ...posture.joints, leftToes: [degrees, 0, 0] },
          limbs: {
            ...posture.limbs,
            leftLeg: leftGoal(posture, leftFoot(degrees), true),
          },
        };
      },
    },
    {
      channels: ["rightLeg"],
      reads: ["root", "rightLeg"],
      start: props.start,
      end: props.end,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const degrees: number = props.degrees(t);
        return {
          ...posture,
          joints: { ...posture.joints, rightToes: [degrees, 0, 0] },
          limbs: {
            ...posture.limbs,
            rightLeg: rightGoal(posture, rightFoot(degrees), true),
          },
        };
      },
    },
  ];
}
