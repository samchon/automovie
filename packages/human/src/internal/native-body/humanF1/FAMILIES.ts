import type { IAutoMovieHumanF1 } from "@automovie/interface";

import { BODY } from "./BODY";
import { DIGITS } from "./DIGITS";
import { LOOSE } from "./LOOSE";

export const FAMILIES: readonly IAutoMovieHumanF1.IMember[] = [
  { family: BODY.trunk, mirrored: false },
  { family: BODY.arm, mirrored: true },
  { family: BODY.hand, mirrored: true },
  { family: BODY.leg, mirrored: true },
  { family: BODY.ear, mirrored: true },
  { family: BODY.nose, mirrored: false },
  { family: BODY.breast, mirrored: true },
  ...DIGITS.map(
    (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IMember => ({
      family: digit.family,
      mirrored: true,
    }),
  ),
  ...LOOSE,
];
