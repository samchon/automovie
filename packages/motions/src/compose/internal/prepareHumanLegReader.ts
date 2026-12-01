import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { formHumanLegGoal } from "./formHumanLegGoal";
import { humanLegGoalAt } from "./humanLegGoalAt";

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
    ? humanFootOffset(body, side, "mtp")
    : undefined;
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
      return humanLegGoalAt(body, posture, side, point, rotation, planted);
    const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.knee(
      body,
      posture,
      side,
      heading,
    );
    return formHumanLegGoal(
      point,
      rotation,
      bend,
      planted && contact !== undefined ? { ...contact } : undefined,
    );
  };
}
