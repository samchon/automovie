import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { DRINKWARE_BORDEAUX_SOURCE } from "./DRINKWARE_BORDEAUX_SOURCE";
import { DRINKWARE_CUP_SOURCE } from "./DRINKWARE_CUP_SOURCE";
import { DRINKWARE_GLASS_SOURCE } from "./DRINKWARE_GLASS_SOURCE";
import { DRINKWARE_ISO_3591_SOURCE } from "./DRINKWARE_ISO_3591_SOURCE";
import { DRINKWARE_LONGNECK_SOURCE } from "./DRINKWARE_LONGNECK_SOURCE";
import { DRINKWARE_LOOP } from "./DRINKWARE_LOOP";
import { DRINKWARE_MUG_SOURCE } from "./DRINKWARE_MUG_SOURCE";
import { DRINKWARE_PET_SOURCE } from "./DRINKWARE_PET_SOURCE";

/** From an empty to a full vessel. */
const FILL: IAutoMovieModelBand = AutoMovieArchetypeBand.of(
  "",
  0,
  1,
  "a share of the capacity, from empty to full",
);

/**
 * The band of each dimension of a drinking vessel, by kind. A mug's and a cup's
 * handle bands are `DRINKWARE_LOOP`. A band not read at its primary source is
 * provisional.
 */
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
    ...DRINKWARE_LOOP,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.25,
      0.35,
      "IKEA 365+ mug package weight 0.29 kg (https://www.ikea.com/ie/en/p/ikea-365-mug-white-20282942/)",
      true,
    ),
  },
  cup: {
    fill: FILL,
    height: AutoMovieArchetypeBand.metres(0.055, 0.055, DRINKWARE_CUP_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(0.09, 0.09, DRINKWARE_CUP_SOURCE),
    ...DRINKWARE_LOOP,
    mass: AutoMovieArchetypeBand.of("kg", 0.18, 0.18, DRINKWARE_CUP_SOURCE),
  },
  glass: {
    fill: FILL,
    height: AutoMovieArchetypeBand.metres(
      0.14,
      0.15,
      DRINKWARE_GLASS_SOURCE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.083,
      0.089,
      DRINKWARE_GLASS_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.3,
      0.45,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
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
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.1,
      0.15,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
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
  waterBottle: {
    fill: FILL,
    height: AutoMovieArchetypeBand.metres(
      0.197,
      0.229,
      DRINKWARE_PET_SOURCE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(0.065, 0.065, DRINKWARE_PET_SOURCE),
    neckDiameter: AutoMovieArchetypeBand.metres(
      0.028,
      0.028,
      DRINKWARE_PET_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.0225,
      0.043,
      DRINKWARE_PET_SOURCE,
      true,
    ),
  },
  wineBottle: {
    fill: FILL,
    height: AutoMovieArchetypeBand.metres(
      0.2895,
      0.329,
      DRINKWARE_BORDEAUX_SOURCE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.0733,
      0.086,
      DRINKWARE_BORDEAUX_SOURCE,
      true,
    ),
    neckDiameter: AutoMovieArchetypeBand.metres(
      0.029,
      0.031,
      "outer neck round the 18.5 mm bore Wikipedia's Wine bottle article states (https://en.wikipedia.org/wiki/Wine_bottle); the wall is an estimate",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.3,
      0.9,
      `${DRINKWARE_BORDEAUX_SOURCE}; range of Wikipedia's Wine bottle article`,
      true,
    ),
  },
};
