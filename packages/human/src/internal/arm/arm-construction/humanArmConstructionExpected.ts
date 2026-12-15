import type {
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandMeasures,
} from "@automovie/interface";

import "../../../generation/hand/palm/AutoMovieHumanHandEvents";
import "../../../generation/hand/palm/AutoMovieHumanHandSide";
import { HUMAN_ARM_PRIOR_PRIOR } from "../arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * Hand measures of a person whose hands are not measured, world
 * millimetres: lines in `[1, stature, hand tape]`.
 *
 * @param stature Stature, mm.
 * @param tape Hand tape, mm.
 * @param scale Calibration millimetres per world millimetre.
 * @returns The hand's measures.
 */
export function humanArmConstructionExpected(
  stature: number,
  tape: number,
  scale: number,
): IAutoMovieHumanHandMeasures {
  function line(w: readonly number[]): number {
    return (w[0]! + w[1]! * stature + w[2]! * tape) * scale;
  }
  const prior: IAutoMovieHumanArmPrior.IExpected =
    HUMAN_ARM_PRIOR_PRIOR.expected;

  return {
    length: line(prior.length),
    palm: line(prior.palm),
    breadth: line(prior.breadth),
    thumb: line(prior.thumb),
  };
}
