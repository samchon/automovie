import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1 } from "@automovie/interface";
import { AutoMovieHumanF1Nostril } from "../../head/AutoMovieHumanF1Nostril";

import { NOSTRIL_RIM_MM } from "./NOSTRIL_RIM_MM";
import { NOSTRIL_MOUTH_MM } from "./NOSTRIL_MOUTH_MM";
import { NOSTRIL_SPREAD_MM } from "./NOSTRIL_SPREAD_MM";
import { drawnIn } from "./drawnIn";
import { spreadOut } from "./spreadOut";

export const CUTTERS: IAutoMovieHumanF1.Cutters = [
  {
    family: AutoMovieHumanF1Nostril,
    mirrored: true,
    cut: (
      family: IAutoMovieHumanConicLoft.IFamily,
    ): IAutoMovieHumanConicLoft.IFamily =>
      spreadOut(
        drawnIn(family, NOSTRIL_RIM_MM),
        NOSTRIL_MOUTH_MM,
        NOSTRIL_SPREAD_MM,
      ),
  },
];
