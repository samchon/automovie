import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/**
 * The straight way from cervicale to suprasternale over the breadth between the acromia.
 * Both end on bones of the upper chest, so no flesh round the neck moves the one from the other.
 *
 * Standing women have 126.5 mm, 0.344 of their own breadth, and standing men 139.8, which is 0.336. Seated
 * groups have 138.0 on the midsize man and 155.7 on the large man, 0.348 and 0.358 of the breadth of
 * people of their size. The share of men lies between their two. A seated small woman has 108.4 mm or
 * 0.318, which lays the notch of a standing one 15 mm too far back.
 *
 * @reference Young et al. (1983), FAA-AM-83-16; McConville et al. (1980), AFAMRL-TR-80-119; Robbins (1983),
 *   UMTRI-83-53-2; ANSUR 1988 (NATICK/TR-89/044) biacromial breadth.
 */
const SHARE: Readonly<Record<IAutoMovieHumanBodyMeasures["sex"], number>> = {
  female: 0.344,
  male: 0.353,
};

/** Level distance from cervicale forward to suprasternale, in the unit of the measures. */
export function humanSuprasternaleForward(
  { sex, biacromialBreadth, cervicaleHeight, suprasternaleHeight }:
  Pick<IAutoMovieHumanBodyMeasures, "sex" | "biacromialBreadth" | "cervicaleHeight" | "suprasternaleHeight">,
): number {
  const [way, down]: [number, number] = [
    SHARE[sex] * biacromialBreadth,
    cervicaleHeight - suprasternaleHeight,
  ];
  return Math.sqrt(Math.max(0, way * way - down * down));
}
