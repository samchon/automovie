import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import type { IHumanFootPrior } from "../../digit/IHumanFootPrior";
import type { IHumanFootHeads } from "../IHumanFootHeads";
import { HUMAN_FOOT_PRIOR_CASCADE_FOOT } from "../foot-prior/HUMAN_FOOT_PRIOR_CASCADE_FOOT";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

// Maestro's cascade shares of the reference foot length: `frame.L` cancels out of
// `(cascade[k] * (frame.L / CASCADE_FOOT)) / frame.L`.
const CASCADE_OFFSETS: readonly number[] = (() => {
  const offsets: number[] = [
    0,
    HUMAN_FOOT_PRIOR_PRIOR.cascade[0]! / HUMAN_FOOT_PRIOR_CASCADE_FOOT,
  ];
  for (let k: number = 1; k < HUMAN_FOOT_PRIOR_PRIOR.cascade.length; ++k)
    offsets.push(
      offsets[k]! -
        HUMAN_FOOT_PRIOR_PRIOR.cascade[k]! / HUMAN_FOOT_PRIOR_CASCADE_FOOT,
    );
  return offsets;
})();

/**
 * The heads of a foot.
 *
 * @param frame The foot's frame.
 */
export function humanFootHeadsOf(
  frame: IHumanFootFrame.IFrame,
): IHumanFootHeads.IHeads {
  const toes: readonly IHumanFootPrior.IToe[] = HUMAN_FOOT_PRIOR_PRIOR.toes;
  const count: number = toes.length;
  const heads: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(count);
  let bx: number = 0;
  let by: number = 0;
  let bz: number = 0;
  for (let k: number = 0; k < count; ++k) {
    const t: IHumanFootPrior.IToe = toes[k]!;
    const head: AutoMovieVector3Tuple = frame.at(
      frame.first + CASCADE_OFFSETS[k]!,
      t.head,
      t.height * frame.L,
    );
    heads[k] = head;
    bx += head[0];
    by += head[1];
    bz += head[2];
  }
  const ball: AutoMovieVector3Tuple = [bx / count, by / count, bz / count];
  return { heads, ball };
}
