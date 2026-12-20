import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { DRINKWARE_CUP_SOURCE } from "./DRINKWARE_CUP_SOURCE";
import { DRINKWARE_ISO_3591_SOURCE } from "./DRINKWARE_ISO_3591_SOURCE";
import { DRINKWARE_LONGNECK_SOURCE } from "./DRINKWARE_LONGNECK_SOURCE";
import { DRINKWARE_MUG_SOURCE } from "./DRINKWARE_MUG_SOURCE";

/** From an empty to a full vessel. */
const FILL: IAutoMovieModelBand = AutoMovieArchetypeBand.of(
  "",
  0,
  1,
  "a share of the capacity, from empty to full",
);

/** Dimensions from whole products or the ISO drawing. */
export const DRINKWARE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeDrinkware.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeDrinkware.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  mug: {
    fill: FILL,
    height: AutoMovieArchetypeBand.metres(
      3.88 * AutoMovieArchetypeUnits.INCH,
      3.88 * AutoMovieArchetypeUnits.INCH,
      DRINKWARE_MUG_SOURCE,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      3.5 * AutoMovieArchetypeUnits.INCH,
      3.5 * AutoMovieArchetypeUnits.INCH,
      DRINKWARE_MUG_SOURCE,
    ),

  },
  cup: {
    fill: FILL,
    height: AutoMovieArchetypeBand.metres(0.055, 0.055, DRINKWARE_CUP_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(0.09, 0.09, DRINKWARE_CUP_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.18, 0.18, DRINKWARE_CUP_SOURCE),
  },
  glass: { fill: FILL },
  wineGlass: {
    fill: FILL,
    height: AutoMovieArchetypeBand.metres(0.15, 0.16, DRINKWARE_ISO_3591_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(
      0.063,
      0.067,
      DRINKWARE_ISO_3591_SOURCE,
    ),
    stemLength: AutoMovieArchetypeBand.metres(
      0.052,
      0.058,
      DRINKWARE_ISO_3591_SOURCE,
    ),
    stemDiameter: AutoMovieArchetypeBand.metres(
      0.008,
      0.01,
      DRINKWARE_ISO_3591_SOURCE,
    ),
    baseDiameter: AutoMovieArchetypeBand.metres(
      0.06,
      0.07,
      DRINKWARE_ISO_3591_SOURCE,
    ),

  },
  beerBottle: {
    fill: FILL,
    neckDiameter: AutoMovieArchetypeBand.metres(
      0.026,
      0.026,
      `${DRINKWARE_LONGNECK_SOURCE}: 26 mm crown finish`,
    ),
  },
  waterBottle: { fill: FILL },
  wineBottle: { fill: FILL },
};
