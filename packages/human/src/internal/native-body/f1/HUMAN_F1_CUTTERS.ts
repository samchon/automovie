import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1 } from "@automovie/interface";
import { AutoMovieHumanF1Nostril } from "../../head/AutoMovieHumanF1Nostril";

import { HUMAN_F1_NOSTRIL_MOUTH_MM } from "./HUMAN_F1_NOSTRIL_MOUTH_MM";
import { HUMAN_F1_NOSTRIL_RIM_MM } from "./HUMAN_F1_NOSTRIL_RIM_MM";
import { HUMAN_F1_NOSTRIL_SPREAD_MM } from "./HUMAN_F1_NOSTRIL_SPREAD_MM";
import { humanF1DrawnIn } from "./humanF1DrawnIn";
import { humanF1SpreadOut } from "./humanF1SpreadOut";

/**
 * Every stored cutter of the figure: each nostril is a loft cut out of the
 * skin (`construction`), so `FAMILIES` does not hold it. Each is listed as
 * stored, with `cut`, the family the figure lofts from it: the nostril is
 * drawn in by its rim and spread past its mouth (`drawnIn`, `spreadOut`). A
 * reader that changes a cutter's stored fields reads through `cut` the wall
 * the figure would cut with them.
 */
export const HUMAN_F1_CUTTERS: IAutoMovieHumanF1.Cutters = [
  {
    family: AutoMovieHumanF1Nostril,
    mirrored: true,
    cut: (
      family: IAutoMovieHumanConicLoft.IFamily,
    ): IAutoMovieHumanConicLoft.IFamily =>
      humanF1SpreadOut(
        humanF1DrawnIn(family, HUMAN_F1_NOSTRIL_RIM_MM),
        HUMAN_F1_NOSTRIL_MOUTH_MM,
        HUMAN_F1_NOSTRIL_SPREAD_MM,
      ),
  },
];
