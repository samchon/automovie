import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { formHumanLegGoal } from "./formHumanLegGoal";
import { prepareHumanLegGoalAt } from "./humanLegGoalAt";

/*
 * Genuine fixed-rotation producer shared by both actual prepared-placement
 * APIs.
 */
export function prepareHumanLegReader(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  fixed: IAutoMovieQuaternion,
  mayPlant: boolean = true,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
) => IAutoMovieHumanLimbGoal {
  const x: number = fixed.x;
  const y: number = fixed.y;
  const z: number = fixed.z;
  const w: number = fixed.w;
  const heading: number = humanFootHeading(fixed);
  const contact: IAutoMovieVector3 | undefined = mayPlant
    ? prepareHumanFootOffset(body, side, "mtp")()
    : undefined;
  const knee: ReturnType<typeof AutoMovieMotionHumanBend.prepareKnee> =
    AutoMovieMotionHumanBend.prepareKnee(body, side);
  const cold: ReturnType<typeof prepareHumanLegGoalAt> = prepareHumanLegGoalAt(
    body,
    side,
  );
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ): IAutoMovieHumanLimbGoal => {
    if (
      !Object.is(rotation.x, x) ||
      !Object.is(rotation.y, y) ||
      !Object.is(rotation.z, z) ||
      !Object.is(rotation.w, w)
    )
      return cold(posture, point, rotation, planted);
    return formHumanLegGoal(
      point,
      rotation,
      knee(posture, heading),
      planted && contact !== undefined ? { ...contact } : undefined,
    );
  };
}
