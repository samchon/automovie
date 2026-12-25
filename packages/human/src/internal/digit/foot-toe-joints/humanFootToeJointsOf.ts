import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import type { IHumanFootPrior } from "../IHumanFootPrior";
import type { IHumanFootToeLines } from "../IHumanFootToeLines";

/**
 * The joints of each toe from its metatarsal head to its tip, hallux first.
 *
 * @param lines The toes' lines.
 */
export function humanFootToeJointsOf(
  lines: readonly IHumanFootToeLines.ILine[],
): AutoMovieVector3Tuple[][] {
  return HUMAN_FOOT_PRIOR_PRIOR.toes.map(
    (
      t: IHumanFootPrior.IToe,
      k: number,
    ): AutoMovieVector3Tuple[] => {
      const head: AutoMovieVector3Tuple = lines[k]!.head;
      const tip: AutoMovieVector3Tuple = lines[k]!.tip;

      return [
        head,
        ...t.joints.map(
          (f: number): AutoMovieVector3Tuple => AutoMovieGeometryCurveMath64.mix(head, tip, f),
        ),
        tip,
      ];
    },
  );
}
