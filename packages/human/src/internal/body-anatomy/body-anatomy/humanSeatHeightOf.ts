import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";

/** Mean height at which the buttocks stand out most, in millimetres (ANSUR II, NATICK/TR-15/007, buttock height). */
const SURVEYED: Readonly<Record<AutoMovieHumanSex, number>> = {
  female: 833.7,
  male: 887.9,
};

/**
 * Likeliest height of the seat for a person who does not state it.
 *
 * The seat rises above the person's own crotch by a share of the stature, so long legs lift it.
 * The share is that of the mean adult. ESTIMATE: its seat and its crotch come from two surveys
 * of different people, so the miss for one person is not known. The crotch is that of
 * `HUMAN_MEASURE_TABLE`, from which the person's own crotch is completed as well.
 *
 * The young have the same share. Published surveys of children put the seat between a hundredth
 * and six hundredths of the stature above the crotch, and differ more between each other at one
 * age than from the adult share.
 *
 * @param crotchHeight Inside leg length and height of the outer ankle together, in millimetres.
 * @returns Height above the floor in millimetres.
 */
export function humanSeatHeightOf(
  sex: AutoMovieHumanSex, { stature, crotchHeight }: { readonly stature: number; readonly crotchHeight: number },
): number {
  const { stature: [tall], inseam: [leg], ankleHeight: [ankle] } = HUMAN_MEASURE_TABLE[sex];
  return crotchHeight + (SURVEYED[sex] - leg! - ankle!) / tall! * stature;
}
