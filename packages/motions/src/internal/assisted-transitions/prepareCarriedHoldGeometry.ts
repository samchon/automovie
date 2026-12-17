import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareHumanCarriedCouplingPoseKey } from "./placement/prepareHumanCarriedCouplingPoseKey";
import { held } from "./prepare-carried-hold-geometry/held";

/**
 * Where each hand of a bearer holds, in that bearer's anchor frame: the borne
 * region it holds on the coupling's key pose, left then right; null for a hand
 * that does not hold.
 * Parameter borne: The borne body.
 * Parameter coupling: The coupling.
 * Parameter row: The carry's row.
 * Returns: At the bearer whose hands and anchor are read, the two holds, each
 * the held region's point and outward normal in that bearer's anchor frame,
 * and the anchor bone; the carry's key posture is read only for a bearer with
 * a hold.
 */
export function prepareCarriedHoldGeometry(
  borne: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  row: IAutoMovieMotionHumanCarried.IRow,
): (role: string) => IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult {
  const placement: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(borne);
  const key: ReturnType<typeof prepareHumanCarriedCouplingPoseKey> =
    prepareHumanCarriedCouplingPoseKey(row);
  return (
    role: string,
  ): IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult =>
    held(borne, coupling, row, placement, role, key);
}
