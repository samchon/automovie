import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import type { IHumanFootPrior } from "../../digit/IHumanFootPrior";
import type { IHumanFootHeads } from "../../foot/IHumanFootHeads";
import { HUMAN_FOOT_PRIOR_CASCADE_FOOT } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_CASCADE_FOOT";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * The heads of a foot.
 *
 * @param frame The foot's frame.
 */
export function humanFootHeadsOf(
  frame: IHumanFootFrame.IFrame,
): IHumanFootHeads.IHeads {
  // Maestro's cascade, in millimetres of his reference foot, scales with the
  // foot's length; the second head leads the first, the rest trail it.
  const scale: number = frame.L / HUMAN_FOOT_PRIOR_CASCADE_FOOT;
  const along: number[] = [
    HUMAN_FOOT_PRIOR_PRIOR.first,
    HUMAN_FOOT_PRIOR_PRIOR.first +
      (HUMAN_FOOT_PRIOR_PRIOR.cascade[0]! * scale) / frame.L,
  ];
  for (
    let k: number = 1;
    k < HUMAN_FOOT_PRIOR_PRIOR.cascade.length;
    k++
  )
    along.push(
      along[along.length - 1]! -
        (HUMAN_FOOT_PRIOR_PRIOR.cascade[k]! * scale) / frame.L,
    );

  const heads: AutoMovieVector3Tuple[] =
    HUMAN_FOOT_PRIOR_PRIOR.toes.map(
      (t: IHumanFootPrior.IToe, k: number): AutoMovieVector3Tuple =>
        frame.at(along[k]!, t.head, t.height * frame.L),
    );
  const ball: AutoMovieVector3Tuple = [0, 1, 2].map(
    (i: number): number =>
      heads.reduce(
        (sum: number, p: AutoMovieVector3Tuple): number => sum + p[i]!,
        0,
      ) / heads.length,
  ) as AutoMovieVector3Tuple;

  return { heads, ball };
}
