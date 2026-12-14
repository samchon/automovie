import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import type { IPhysicalSpanPosePlacedLimb } from "./IPhysicalSpanPosePlacedLimb";

/** Prepare the limbs of a body's support pattern; none without one. */
export function preparePhysicalSpanPoseLimbs(
  body: IAutoMoviePhysicalSimulationInput.IBody,
): readonly IPhysicalSpanPosePlacedLimb[] {
  const pattern = body.supportTracking?.pattern ?? body.balance?.pattern;
  return (pattern?.limbs ?? []).map(
    (limb: IPhysicalSpanPosePlacedLimb["limb"]): IPhysicalSpanPosePlacedLimb => ({
      limb,
      joint: body.profile.joints.find(
        (candidate: IAutoMoviePhysicalJoint): boolean =>
          candidate.child === limb.chain[0],
      ),
      endpoint: preparePhysicalSupportPoint(
        limb.localPoint,
      ),
    }),
  );
}
