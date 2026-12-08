import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_BODY_FAT_MEN_NATURAL_WAIST } from "./HUMAN_BODY_FAT_MEN_NATURAL_WAIST";

/**
 * The US Navy circumference estimate of body fat percentage, in its
 * centimetre form with Siri's density equation: women from the natural
 * waist, hip and neck, men from the navel-level abdomen and neck, both with
 * stature. The neck girth is taken below the larynx, as the neck control is.
 *
 * @param sex The person's sex, which selects the equation.
 * @param stature Stature, mm.
 * @param neckGirth Neck girth below the larynx, mm.
 * @param waist Natural waist girth, mm.
 * @param hip Hip (buttock) girth, mm.
 * @returns Body fat percentage, held inside the typed field's bounds, 3 to 70.
 */
export function humanBodyFatNavy(
  sex: AutoMovieHumanSex,
  stature: number,
  neckGirth: number,
  waist: number,
  hip: number,
): number {
  function cm(mm: number): number {
    return mm / 10;
  }
  const neck: number = cm(neckGirth);
  const percent: number =
    sex === "female"
      ? 495 /
          (1.29579 -
            0.35004 * Math.log10(cm(waist + hip) - neck) +
            0.221 * Math.log10(cm(stature))) -
        450
      : 495 /
          (1.0324 -
            0.19077 *
              Math.log10(
                cm(
                  (waist -
                    HUMAN_BODY_FAT_MEN_NATURAL_WAIST.a -
                    HUMAN_BODY_FAT_MEN_NATURAL_WAIST.buttock * hip) /
                    HUMAN_BODY_FAT_MEN_NATURAL_WAIST.omphalion,
                ) - neck,
              ) +
            0.15456 * Math.log10(cm(stature))) -
        450;

  // The typed field's bounds hold the estimate: a tape set no adult shows
  // would otherwise leave them.
  return Math.min(70, Math.max(3, percent));
}
