import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import { humanFootToeJointsOf } from "../../digit/foot-toe-joints/humanFootToeJointsOf";
import { humanFootToeLinesOf } from "../../digit/foot-toe-lines/humanFootToeLinesOf";
import type { IHumanFootBones } from "../IHumanFootBones";
import type { IHumanFootHeads } from "../IHumanFootHeads";
import { humanFootFrameOf } from "../foot-frame/humanFootFrameOf";
import { humanFootGeometrySided } from "../foot-geometry/humanFootGeometrySided";
import { humanFootHeadsOf } from "../foot-heads/humanFootHeadsOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * The front of the calcaneus ahead of the heel, per foot length: the grown
 * calcaneus' length in women and men. ESTIMATE: the shares are Anderson, Blais
 * and Green 1956's (Am. J. Phys. Anthropol. 14:287-308) as a later paper quotes
 * them, not read in their own tables.
 */
const CALCANEUS: Record<AutoMovieHumanSex, number> = {
  female: 0.289,
  male: 0.302,
};

/**
 * A foot's centres.
 *
 * @param d Dimensions in calibration millimetres.
 * @param sign 1 for the left foot, -1 for the right's reflected centres.
 * @param sex The resolved anatomical sex.
 */
export function humanFootBonesOf(
  d: IHumanFootFrame.IDimensions,
  sign: 1 | -1,
  sex: AutoMovieHumanSex,
): IHumanFootBones.IBones {
  const frame: IHumanFootFrame.IFrame =
    humanFootFrameOf(d);
  const heads: IHumanFootHeads.IHeads =
    humanFootHeadsOf(frame);
  const ankle: AutoMovieVector3Tuple = [0, frame.H, 0];
  function sided(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanFootGeometrySided(p, sign);
  }
  // The joint crosses the ankle-to-ball line at the calcaneus' front.
  const ahead: number = (CALCANEUS[sex] -
    HUMAN_FOOT_PRIOR_PRIOR.ankle[0]) *
    frame.L;

  return {
    ankle,
    transverse: sided(
      AutoMovieGeometryCurveMath64.mix(ankle, heads.ball, ahead / heads.ball[0]),
    ),
    ball: sided(heads.ball),
    toes: humanFootToeJointsOf(humanFootToeLinesOf(frame, heads.heads)).map(
      (joints: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] =>
        joints.map(sided),
    ),
  };
}
