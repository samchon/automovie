import type { AutoMovieVector3Tuple, IAutoMovieHumanFootBones, IAutoMovieHumanFootFrame, IAutoMovieHumanFootHeads, IAutoMovieHumanFootToeLines } from "@automovie/interface";
import { AutoMovieHumanFootColumn } from "../../../generation/AutoMovieHumanFootColumn";
import { AutoMovieHumanFootFrame } from "../../../generation/AutoMovieHumanFootFrame";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootHeads } from "../../../generation/AutoMovieHumanFootHeads";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";
import { AutoMovieHumanFootToeJoints } from "../../../generation/AutoMovieHumanFootToeJoints";
import { AutoMovieHumanFootToeLines } from "../../../generation/AutoMovieHumanFootToeLines";

export function of(
  d: IAutoMovieHumanFootFrame.IDimensions,
  sign: 1 | -1,
): IAutoMovieHumanFootBones.ICentres {
  const frame: IAutoMovieHumanFootFrame.IFrame =
    AutoMovieHumanFootFrame.of(d);
  const heads: IAutoMovieHumanFootHeads.IHeads =
    AutoMovieHumanFootHeads.of(frame);
  const lines: IAutoMovieHumanFootToeLines.ILine[] =
    AutoMovieHumanFootToeLines.of(frame, heads.heads);
  function sided(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return AutoMovieHumanFootGeometry.sided(p, sign);
  }

  return {
    frame,
    lines,
    bones: {
      ankle: [0, frame.H, 0],
      malleoli: {
        lateral: sided(
          AutoMovieHumanFootColumn.centre(
            "lateral",
            frame,
            AutoMovieHumanFootPrior.PRIOR.malleoli.lateral.height,
          ),
        ),
        medial: sided(
          AutoMovieHumanFootColumn.centre(
            "medial",
            frame,
            AutoMovieHumanFootPrior.PRIOR.malleoli.medial.height,
          ),
        ),
      },
      heads: heads.heads.map(sided),
      ball: sided(heads.ball),
      toes: AutoMovieHumanFootToeJoints.of(lines).map(
        (joints: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] =>
          joints.map(sided),
      ),
    },
  };
}
