import type {
  AutoMovieHumanSex,
  IAutoMovieAffineCoefficients,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandMeasures,
} from "@automovie/interface";

import { HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE } from "../../body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE";
import { HUMAN_ARM_PRIOR_PRIOR } from "../arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * Hand measures of a person whose hands are not measured, world
 * millimetres: hand length on stature (ANSUR II), palm and thumb as its
 * surveys' shares of hand length, and hand breadth on the hand circumference
 * (ANSUR 1988).
 *
 * @param stature Stature, mm.
 * @param tape Hand circumference, mm.
 * @param sex The person's sex.
 * @param scale Calibration millimetres per world millimetre.
 * @returns The hand's measures.
 */
export function humanArmConstructionExpected(
  stature: number,
  tape: number,
  sex: AutoMovieHumanSex,
  scale: number,
): IAutoMovieHumanHandMeasures {
  const female: boolean = sex === "female";
  const prior: IAutoMovieHumanArmPrior.IExpected =
    HUMAN_ARM_PRIOR_PRIOR.expected[female ? 0 : 1]!;
  const breadth: IAutoMovieAffineCoefficients =
    HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE[female ? 0 : 1];
  const length: number = prior.length[0]! + prior.length[1]! * stature;
  return {
    length: length * scale,
    palm: prior.palm * length * scale,
    breadth: (breadth.a + breadth.b * tape) * scale,
    thumb: prior.thumb * length * scale,
  };
}
