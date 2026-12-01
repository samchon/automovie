import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { resolveCarriedHoldGeometry } from "./resolveCarriedHoldGeometry";
import { prepareHumanCarriedCouplingPoseKey } from "./humanCarriedCouplingPoseKey";

/*
 * Where each hand of a bearer holds, in that bearer's anchor frame: the borne
 * region it holds on the coupling's key pose, left then right; null for a
 * hand that does not hold.
 * Parameter borne: The borne body.
 * Parameter coupling: The coupling.
 * Parameter row: The carry's row.
 * Parameter role: The bearer's role; the coupling's first bearer when absent.
 * Returns: The two holds, each the held region's point and outward normal in
 * that bearer's anchor frame, and the anchor bone.
 */
export function humanCarriedCouplingPoseHolds(
  borne: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  row: IAutoMovieMotionHumanCarried.IRow,
  role: string = coupling.bearer,
): IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult {
  return resolveCarriedHoldGeometry(
    borne,
    coupling,
    row,
    role,
    (
      carried: IAutoMovieMotionHumanCarried.IRow,
      legs: readonly [number, number, number],
    ): IAutoMovieMotionHumanPosture =>
      prepareHumanCarriedCouplingPoseKey(carried)(legs),
  );
}
