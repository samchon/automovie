import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";

/**
 * Palm length of a hand whose palm was not measured, in millimetres: the share that the
 * average hand of the sex has of its length, both taken from the wrist joint.
 *
 * @param length Hand length from stylion to the tip of the middle finger, mm.
 */
export function humanPalmLengthOf(
  length: number,
  sex: AutoMovieHumanSex,
): number {
  const { handLength, palmLength } = HUMAN_MEASURE_TABLE[sex];
  const past = (measure: number): number => measure -
    HUMAN_ARM_BONES_STYLION_WRIST;
  return HUMAN_ARM_BONES_STYLION_WRIST +
    (past(length) *
    past(palmLength[0]!)) / past(handLength[0]!);
}
