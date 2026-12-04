import type { AutoMovieHumanSex } from "@automovie/interface";

import { MEN_NATURAL_WAIST } from "./MEN_NATURAL_WAIST";

export function navy(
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
                    MEN_NATURAL_WAIST.a -
                    MEN_NATURAL_WAIST.buttock * hip) /
                    MEN_NATURAL_WAIST.omphalion,
                ) - neck,
              ) +
            0.15456 * Math.log10(cm(stature))) -
        450;

  // The typed field's bounds hold the estimate: a tape set no adult shows
  // would otherwise leave them.
  return Math.min(70, Math.max(3, percent));
}
