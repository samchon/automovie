import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { prepareSwingTwistRegion } from "../swing-twist-region/prepareSwingTwistRegion";
import { HUMANOID_SWING_TWIST } from "./HUMANOID_SWING_TWIST";
import { swingTwistBasisOf } from "./swingTwistBasisOf";

export function prepareSwingTwistRange(
  bone: AutoMovieHumanoidBone,
  joint: IAutoMovieJointRotationFrame,
  constraint: IAutoMovieJointConstraint,
): IAutoMoviePreparedJointRotationFrame {
  const { axes, frame, swing } = joint;
  const canonical =
    HUMANOID_SWING_TWIST[BONE_INDEX[bone]];
  const shared = canonical?.axes === axes ? canonical : undefined;
  if (
    shared?.constraint === constraint &&
    shared.frame === frame &&
    (swing === undefined || swing === shared.swing)
  )
    return shared;
  const prepared = {
    axes,
    frame,
    swing: swing ?? shared?.swing ?? swingTwistBasisOf(axes),
  };
  return {
    ...prepared,
    region: prepareSwingTwistRegion(constraint, prepared),
  };
}
