import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHead,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkTargetPoint } from "../trunk-clearance/prepareHumanTrunkTargetPoint";
import { resolveHumanHeadTargetRegion } from "./resolveHumanHeadTargetRegion";

/**
 * A head point's world place on a posture: the body's surface region of that
 * name on its bone, read by forward kinematics of the posture's set joints
 * (the head rides the trunk, whatever the limb goals do).
 */
export function prepareHumanHeadTargetPoint(
  context: IAutoMovieMotionHumanActionContext,
  point: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]>,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  return prepareHumanTrunkTargetPoint(
    context,
    resolveHumanHeadTargetRegion(point),
  );
}
