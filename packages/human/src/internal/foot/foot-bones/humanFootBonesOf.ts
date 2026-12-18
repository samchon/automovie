import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootBones,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootHeads,
  IAutoMovieHumanFootToeLines,
} from "@automovie/interface";

import { humanFootToeJointsOf } from "../../digit/foot-toe-joints/humanFootToeJointsOf";
import { humanFootToeLinesOf } from "../../digit/foot-toe-lines/humanFootToeLinesOf";
import { humanFootHeadsOf } from "../../head/foot-heads/humanFootHeadsOf";
import { humanFootFrameOf } from "../foot-frame/humanFootFrameOf";
import { humanFootGeometrySided } from "../foot-geometry/humanFootGeometrySided";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * A foot's centres.
 *
 * @param d Dimensions in calibration millimetres.
 * @param sign 1 for the left foot, -1 for the right's reflected centres.
 */
export function humanFootBonesOf(
  d: IAutoMovieHumanFootFrame.IDimensions,
  sign: 1 | -1,
): IAutoMovieHumanFootBones.ICentres {
  const frame: IAutoMovieHumanFootFrame.IFrame =
    humanFootFrameOf(d);
  const heads: IAutoMovieHumanFootHeads.IHeads =
    humanFootHeadsOf(frame);
  const lines: IAutoMovieHumanFootToeLines.ILine[] =
    humanFootToeLinesOf(frame, heads.heads);
  function sided(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanFootGeometrySided(p, sign);
  }
  function malleolus(which: "lateral" | "medial"): AutoMovieVector3Tuple {
    return sided(frame.at(...HUMAN_FOOT_PRIOR_PRIOR.malleoli[which], frame.H));
  }

  return {
    frame,
    lines,
    bones: {
      ankle: [0, frame.H, 0],
      malleoli: {
        lateral: malleolus("lateral"),
        medial: malleolus("medial"),
      },
      heads: heads.heads.map(sided),
      ball: sided(heads.ball),
      toes: humanFootToeJointsOf(lines).map(
        (joints: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] =>
          joints.map(sided),
      ),
    },
  };
}
