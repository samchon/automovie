import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { GroomingPropDrawFigures } from "./GroomingPropDrawFigures";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";
import type { IGroomingPropDrawKindModels } from "./IGroomingPropDrawKindModels";

/**
 * Tubes by width, and razors by length and mass.
 *
 * The review of `gilletteMach3` was not opened; a search quotes its figures.
 *

 * @reference Alltub, laminate tubes data sheet,
 *   https://www.alltub.com/wp-content/uploads/2024/04/ft-tubes-lamines-en.pdf:
 *   the diameters it lists.
 * @reference Edwin Jagger, Grey Chrome Mach 3 razor,
 *   https://www.edwinjagger.co.uk/edwin-jagger-grey-chrome-mach-3-razor.html:
 *   129 mm and 87 g.
 * @reference [Tools of Men](https://www.toolsofmen.com/?p=46812): the length of
 *   about 5.4 in and the 35 g of `gilletteMach3`.
 */
export const GROOMING_PROP_DRAW_MODELS: Readonly<{
  [K in GroomingPropDrawKind]?: Readonly<Record<IGroomingPropDrawKindModels[K], GroomingPropDrawFigures>>;
}> = {
  tube: {
    alltub13_5: { width: 0.0135 },
    alltub19: { width: 0.019 },
    alltub22: { width: 0.022 },
    alltub25: { width: 0.025 },
    alltub28: { width: 0.028 },
    alltub30: { width: 0.03 },
    alltub35: { width: 0.035 },
    alltub38: { width: 0.038 },
    alltub40: { width: 0.04 },
    alltub50: { width: 0.05 },
  },
  razor: {
    edwinJagger: { length: 0.129, mass: 0.087 },
    gilletteMach3: {
      length: 5.4 * AutoMovieArchetypeUnits.INCH,
      mass: 0.035,
    },
  },
};
