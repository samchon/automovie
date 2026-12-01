import type {
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import type { IHumanRetiming } from "./IHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanTrackBase } from "./retimeHumanTrackBase";

/*
 * A posture's prepared fits moved in time, each curve by the chain rule.
 */
export function retimeHumanFits(
  fits: IAutoMovieMotionHumanPreparedFits,
  retiming: IHumanRetiming,
): IAutoMovieMotionHumanPreparedFits {
  const { offset, scale }: IHumanRetiming = retiming;
  return {
    limbs: fits.limbs.map(
      (
        fit: IAutoMovieMotionHumanPreparedFits.ILimb,
      ): IAutoMovieMotionHumanPreparedFits.ILimb => ({
        ...fit,
        from: offset + scale * fit.from,
        to: offset + scale * fit.to,
        position: retimeHumanCurve(fit.position, offset, scale),
        rotation: retimeHumanCurve(fit.rotation, offset, scale),
        swivel: retimeHumanCurve(fit.swivel, offset, scale),
        twist: retimeHumanCurve(fit.twist, offset, scale),
      }),
    ),
    joints: fits.joints.map(
      (
        track: IAutoMovieMotionHumanPreparedJoint,
      ): IAutoMovieMotionHumanPreparedJoint => ({
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        angles: retimeHumanCurve(track.angles, offset, scale),
      }),
    ),
  };
}
