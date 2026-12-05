import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegReader } from "../limb-swivel/prepareHumanLegReader";

/**
 * Prepare an unchanged foot placement for current root-dependent leg goals.
 * Parameter body: The unchanged body supplying the knee and toe rest geometry.
 * Parameter side: The leg.
 * Parameter placement: The unchanged ankle point and foot rotation, borrowed
 * without mutation.
 * Parameter planted: Whether every emitted goal bears on the floor.
 * Returns: A fresh goal with an actual current knee hint; point/rotation
 * retain goal's borrowed placement convention and contacts are fresh
 * vectors.
 */
export function prepareHumanLegGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
) => IAutoMovieHumanLimbGoal {
  const point: IAutoMovieVector3 = placement.ankle;
  const rotation: IAutoMovieQuaternion = placement.rotation;
  const read: (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ) => IAutoMovieHumanLimbGoal = prepareHumanLegReader(
    body,
    side,
    rotation,
    planted,
  );
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  ): IAutoMovieHumanLimbGoal => read(posture, point, rotation, planted);
}
