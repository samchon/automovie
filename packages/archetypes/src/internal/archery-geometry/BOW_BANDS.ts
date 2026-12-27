import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { noted } from "../authored-measures/noted";
import { BOW_EASTON_SOURCE } from "./BOW_EASTON_SOURCE";
import { BOW_HORSE_BOW_SOURCE } from "./BOW_HORSE_BOW_SOURCE";
import { BOW_PAYNE_SOURCE } from "./BOW_PAYNE_SOURCE";
import { BOW_WARBOW_SOURCE } from "./BOW_WARBOW_SOURCE";

/**
 * The band of each free dimension of createBow a kind's model and draw
 * weight leave, by kind, with the sources they are read at: kept apart from the
 * producer so each file stays within its size. Read only as `AutoMovieArchetypeBow.BANDS`;
 * a recurve's brace is its model's (`AutoMovieArchetypeBow.BRACES`), and every band names
 * its source. The author supplies measurements absent from the chosen model.
 */
export const BOW_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBow.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBow.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  longbow: {
    length: AutoMovieArchetypeBand.metres(
      1.67,
      66 * AutoMovieArchetypeUnits.INCH,
      BOW_WARBOW_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.value("m", 0.02979, BOW_WARBOW_SOURCE),
  },
  recurve: {
    nockHeight: AutoMovieArchetypeBand.value(
      "m",
      0.5 * AutoMovieArchetypeUnits.INCH,
      BOW_EASTON_SOURCE,
    ),
  },
  horseBow: {
    brace: AutoMovieArchetypeBand.metres(0.14, 0.15, BOW_HORSE_BOW_SOURCE),
  },
  crossbow: {
    length: AutoMovieArchetypeBand.value(
      "m",
      30 * AutoMovieArchetypeUnits.INCH,
      noted(BOW_PAYNE_SOURCE, 'p. 101, the bow "Between extremes, 2 ft. 6 in."'),
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      1.5 * AutoMovieArchetypeUnits.INCH,
      noted(
        BOW_PAYNE_SOURCE,
        'p. 93, the stock\'s "Thickness, 1½ in.", the fore-stock the bow hand takes',
      ),
    ),
    brace: AutoMovieArchetypeBand.value(
      "m",
      5 * AutoMovieArchetypeUnits.INCH,
      noted(
        BOW_PAYNE_SOURCE,
        'p. 116, "the front of the string should be 5 in. from the inside upper edge of the centre of the bow"',
      ),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      10 * AutoMovieArchetypeUnits.POUND,
      12 * AutoMovieArchetypeUnits.POUND,
      noted(
        BOW_PAYNE_SOURCE,
        'p. 15, the sporting crossbow "from 10 lbs. to 12 lbs. if a cranequin"; Chapter XIX\'s crossbow, built here, is the sporting one, "of slightly larger size" in war',
      ),
    ),
  },
};
