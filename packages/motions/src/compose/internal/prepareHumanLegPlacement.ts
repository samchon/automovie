import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanLegReader } from "./prepareHumanLegReader";

/*
 * Prepare fixed foot-rotation geometry for varying ankle and bearing goals.
 * Parameter body: The unchanged body supplying rest knee/toe geometry.
 * Parameter side: The leg.
 * Parameter rotation: The copied fixed quaternion values used only when every
 * current component matches by Object.is.
 * Returns: A reader of actual posture/root/yaw, ankle/rotation placement and
 * bearing. Goals/contacts are fresh while ankle/rotation retain goal's
 * borrowed-reference convention; a changed rotation uses ordinary cold goal
 * geometry.
 */
export function prepareHumanLegPlacement(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
) => IAutoMovieHumanLimbGoal {
  const read: (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ) => IAutoMovieHumanLimbGoal = prepareHumanLegReader(
    body,
    side,
    rotation,
  );
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    placement: IAutoMovieMotionHumanFoot.IPlacement,
    planted: boolean,
  ): IAutoMovieHumanLimbGoal =>
    read(posture, placement.ankle, placement.rotation, planted);
}
