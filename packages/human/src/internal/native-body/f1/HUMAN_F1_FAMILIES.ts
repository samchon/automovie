import type { IAutoMovieHumanF1 } from "@automovie/interface";

import { HUMAN_F1_BODY } from "./HUMAN_F1_BODY";
import { HUMAN_F1_DIGITS } from "./HUMAN_F1_DIGITS";
import { HUMAN_F1_LOOSE } from "./HUMAN_F1_LOOSE";

/** Every authored family of the figure. */
export const HUMAN_F1_FAMILIES: readonly IAutoMovieHumanF1.IMember[] = [
  { family: HUMAN_F1_BODY.trunk, mirrored: false },
  { family: HUMAN_F1_BODY.arm, mirrored: true },
  { family: HUMAN_F1_BODY.hand, mirrored: true },
  { family: HUMAN_F1_BODY.leg, mirrored: true },
  { family: HUMAN_F1_BODY.ear, mirrored: true },
  { family: HUMAN_F1_BODY.nose, mirrored: false },
  { family: HUMAN_F1_BODY.breast, mirrored: true },
  ...HUMAN_F1_DIGITS.map(
    (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IMember => ({
      family: digit.family,
      mirrored: true,
    }),
  ),
  ...HUMAN_F1_LOOSE,
];
