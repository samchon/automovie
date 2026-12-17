import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";

/**
 * The pulp's factor at a share of the line.
 *
 * @param index Which toe, 0 for the hallux.
 * @returns The factor by ratio along the line from the metatarsal head.
 */
export function humanFootToePulpPrepareFactor(
  index: number,
): (
  ratio: number,
) => number {
  const pulp: number = HUMAN_FOOT_PRIOR_PRIOR.toes[index]!.pulp;

  return humanMonotoneCubicPrepareInterpolate([
    [0, 1],
    [FROM, 1],
    [AT, pulp],
    [1, pulp],
  ]);
}

/**
 * Share of a toe's line where its pulp starts to widen. Convention.
 */
const FROM: number = 0.5;

/**
 * Share of a toe's line where its pulp reaches its ratio. Convention.
 */
const AT: number = 0.82;
