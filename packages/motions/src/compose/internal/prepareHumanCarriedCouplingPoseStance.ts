import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareBendLowerLower } from "../../internal/bend-lowering/prepareBendLowerLower";

/*
 * A bearer at the origin in the performer's actual standing posture
 * (`stand.posture`), lowered as a squat by the stance's depth with the trunk
 * inclined by its angle (`bendLowerLower`). The standing alignment, planted
 * feet and minimum knee bend are the same at zero and at every nonzero
 * inclination or depth, so the stance has no finite jump at zero.
 * Parameter body: The bearer's body.
 * Returns: The reader of the posture from the stance: the trunk's forward
 * inclination, degrees, and the lowering, a share of a squat's drop.
 */
export function prepareHumanCarriedCouplingPoseStance(
  body: IAutoMovieMotionHumanBody,
): (
  bent: IAutoMovieMotionHumanCarriedCouplingPose.IStanceBent,
) => IAutoMovieMotionHumanPosture {
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const lower: ReturnType<typeof prepareBendLowerLower> =
    prepareBendLowerLower(body, "squat");
  return (
    bent: IAutoMovieMotionHumanCarriedCouplingPose.IStanceBent,
  ): IAutoMovieMotionHumanPosture =>
    lower(standing, bent.incline, bent.depth, 0);
}
