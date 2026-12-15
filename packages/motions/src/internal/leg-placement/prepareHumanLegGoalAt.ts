import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { formHumanLegGoal } from "../limb-chain-placement/formHumanLegGoal";

/**
 * Original cold heading, current knee and actual bearing-contact admission
 * order.
 */
export function prepareHumanLegGoalAt(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
  heading?: number,
) => IAutoMovieHumanLimbGoal {
  const joint: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "mtp",
  )();
  const knee: ReturnType<typeof AutoMovieMotionHumanBend.prepareKnee> =
    AutoMovieMotionHumanBend.prepareKnee(body, side);
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
    heading: number = humanFootHeading(rotation),
  ): IAutoMovieHumanLimbGoal =>
    formHumanLegGoal(
      point,
      rotation,
      knee(posture, heading),
      planted ? joint : undefined,
    );
}
