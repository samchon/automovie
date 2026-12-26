import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/**
 * The acromion lies this share of the breadth between the acromia before cervicale.
 *
 * ESTIMATE: 32 mm on a woman of mean breadth and 36 on a man. Erect groups have 22 and 27 mm,
 * and photographs of relaxed people from the side have up to 50. A clavicle and a scapula carry
 * the point round the chest, so it goes with their breadth.
 *
 * @reference Young et al. (1983), FAA-AM-83-16; McConville et al. (1980), AFAMRL-TR-80-119.
 */
const SHARE: number = 0.088;

/** Level distance from the ankles' midpoint forward to the shoulder points, in the unit of the measures. */
export function humanAcromionForward(
  { cervicaleForward, biacromialBreadth }: Pick<IAutoMovieHumanBodyMeasures, "cervicaleForward" | "biacromialBreadth">,
): number {
  return cervicaleForward + SHARE * biacromialBreadth;
}
