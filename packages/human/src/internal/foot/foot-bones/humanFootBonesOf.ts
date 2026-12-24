import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type { AutoMovieHumanSex, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import type { IHumanFootToeLines } from "../../digit/IHumanFootToeLines";
import { humanFootToeJointsOf } from "../../digit/foot-toe-joints/humanFootToeJointsOf";
import { humanFootToeLinesOf } from "../../digit/foot-toe-lines/humanFootToeLinesOf";
import { humanFootHeadsOf } from "../../head/foot-heads/humanFootHeadsOf";
import type { IHumanFootBones } from "../IHumanFootBones";
import type { IHumanFootHeads } from "../IHumanFootHeads";
import { humanFootFrameOf } from "../foot-frame/humanFootFrameOf";
import { humanFootGeometrySided } from "../foot-geometry/humanFootGeometrySided";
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
): IHumanFootBones.ICentres {
  const frame: IHumanFootFrame.IFrame =
    humanFootFrameOf(d);
  const heads: IHumanFootHeads.IHeads =
    humanFootHeadsOf(frame);
  const lines: IHumanFootToeLines.ILine[] =
    humanFootToeLinesOf(frame, heads.heads);
  const ankle: AutoMovieVector3Tuple = [0, frame.H, 0];
  function sided(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanFootGeometrySided(p, sign);
  }
  function malleolus(which: "lateral" | "medial"): AutoMovieVector3Tuple {
    return sided(frame.at(...HUMAN_FOOT_PRIOR_PRIOR.malleoli[which], frame.H));
  }
  // The joint crosses the ankle-to-ball line at the calcaneus' front. The
  // foot's axis is level and square to its lateral direction.
  const ballAhead: number =
    heads.ball[0] * frame.lateral[2] - heads.ball[2] * frame.lateral[0];
  const jointAhead: number = (CALCANEUS[sex] - frame.ankleSite[0]) * frame.L;

  return {
    frame,
    lines,
    bones: {
      ankle,
      malleoli: {
        lateral: malleolus("lateral"),
        medial: malleolus("medial"),
      },
      transverse: sided(
        AutoMovieGeometryCurveMath64.mix(
          ankle,
          heads.ball,
          jointAhead / ballAhead,
        ),
      ),
      heads: heads.heads.map(sided),
      ball: sided(heads.ball),
      toes: humanFootToeJointsOf(lines).map(
        (joints: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] =>
          joints.map(sided),
      ),
    },
  };
}
