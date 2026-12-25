import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import type { IHumanFootPrior } from "../IHumanFootPrior";
import type { IHumanFootToeLines } from "../IHumanFootToeLines";

/**
 * The lines of a foot's five toes, each from its metatarsal head's centre to
 * its apex. A toe runs through the middle of its distal pad as MakeHuman's
 * average young woman's and man's toes do.
 *
 * @reference [MakeHuman](https://github.com/makehumancommunity/makehuman): the place of
 * a toe's line
 * @param frame The foot's frame.
 * @param heads The metatarsal heads' centres, hallux first.
 */
export function humanFootToeLinesOf(
  frame: IHumanFootFrame.IFrame,
  heads: readonly AutoMovieVector3Tuple[],
): IHumanFootToeLines.ILine[] {
  return HUMAN_FOOT_PRIOR_PRIOR.toes.map(
    (
      t: IHumanFootPrior.IToe,
      k: number,
    ): IHumanFootToeLines.ILine => {
      const head: AutoMovieVector3Tuple = heads[k]!;
      const plan: AutoMovieVector3Tuple = frame.at(t.tip[0], t.tip[1], head[1]);

      // The pad's share of the line in plan, where its height is the pad's.
      const pad: AutoMovieVector3Tuple = frame.at(t.pad[0], t.pad[1], head[1]);
      const dx: number = plan[0] - head[0];
      const dz: number = plan[2] - head[2];
      const share: number =
        ((pad[0] - head[0]) * dx + (pad[2] - head[2]) * dz) / (dx * dx + dz * dz);
      const y: number = head[1] + (t.pad[2] * frame.L - head[1]) / share;
      return { head, tip: frame.at(t.tip[0], t.tip[1], y) };
    },
  );
}
