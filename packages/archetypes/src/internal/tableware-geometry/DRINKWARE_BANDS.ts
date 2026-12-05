import "@automovie/engine";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrinkware } from "../../props/AutoMovieArchetypeDrinkware";
import { DRINKWARE_BANDS_DATA_BORDEAUX } from "./DRINKWARE_BANDS_DATA_BORDEAUX";
import { DRINKWARE_BANDS_DATA_CUP } from "./DRINKWARE_BANDS_DATA_CUP";
import { DRINKWARE_BANDS_DATA_GLASS } from "./DRINKWARE_BANDS_DATA_GLASS";
import { DRINKWARE_BANDS_DATA_ISO_3591 } from "./DRINKWARE_BANDS_DATA_ISO_3591";
import { DRINKWARE_BANDS_DATA_LONGNECK } from "./DRINKWARE_BANDS_DATA_LONGNECK";
import { DRINKWARE_BANDS_DATA_LOOP } from "./DRINKWARE_BANDS_DATA_LOOP";
import { DRINKWARE_BANDS_DATA_MUG } from "./DRINKWARE_BANDS_DATA_MUG";
import { DRINKWARE_BANDS_DATA_PET } from "./DRINKWARE_BANDS_DATA_PET";
import { kgDrinkwareBandsData } from "./kgDrinkwareBandsData";

/**
 * The band of each free dimension of createDrinkware, by kind, with the
 * sources they are read at: kept apart from the producer so each file stays
 * within its size. One cited band per dimension per kind, in metres and
 * kilograms, read as `createDrinkware.BANDS`, a mug's and a cup's handle bands
 * also as `createDrinkware.LOOP`; every band names its source, and one not read
 * at its primary source is provisional.
 */
export const DRINKWARE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeDrinkware.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeDrinkware.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  mug: {
    height: AutoMovieArchetypeBand.metres(
      3.88 * AutoMovieArchetypeUnits.INCH,
      3.88 * AutoMovieArchetypeUnits.INCH,
      DRINKWARE_BANDS_DATA_MUG,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      3.5 * AutoMovieArchetypeUnits.INCH,
      3.5 * AutoMovieArchetypeUnits.INCH,
      DRINKWARE_BANDS_DATA_MUG,
    ),
    ...DRINKWARE_BANDS_DATA_LOOP,
    mass: kgDrinkwareBandsData(
      0.25,
      0.35,
      "IKEA 365+ mug package weight 0.29 kg (https://www.ikea.com/ie/en/p/ikea-365-mug-white-20282942/)",
      true,
    ),
  },
  cup: {
    height: AutoMovieArchetypeBand.metres(0.055, 0.055, DRINKWARE_BANDS_DATA_CUP),
    diameter: AutoMovieArchetypeBand.metres(0.09, 0.09, DRINKWARE_BANDS_DATA_CUP),
    ...DRINKWARE_BANDS_DATA_LOOP,
    mass: kgDrinkwareBandsData(0.18, 0.18, DRINKWARE_BANDS_DATA_CUP),
  },
  glass: {
    height: AutoMovieArchetypeBand.metres(
      0.14,
      0.15,
      DRINKWARE_BANDS_DATA_GLASS,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.083,
      0.089,
      DRINKWARE_BANDS_DATA_GLASS,
      true,
    ),
    mass: kgDrinkwareBandsData(
      0.3,
      0.45,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  wineGlass: {
    height: AutoMovieArchetypeBand.metres(
      0.15,
      0.16,
      DRINKWARE_BANDS_DATA_ISO_3591,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.063,
      0.067,
      DRINKWARE_BANDS_DATA_ISO_3591,
    ),
    stemLength: AutoMovieArchetypeBand.metres(
      0.052,
      0.058,
      DRINKWARE_BANDS_DATA_ISO_3591,
    ),
    stemDiameter: AutoMovieArchetypeBand.metres(
      0.008,
      0.01,
      DRINKWARE_BANDS_DATA_ISO_3591,
    ),
    baseDiameter: AutoMovieArchetypeBand.metres(
      0.06,
      0.07,
      DRINKWARE_BANDS_DATA_ISO_3591,
    ),
    mass: kgDrinkwareBandsData(
      0.1,
      0.15,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  beerBottle: {
    neckDiameter: AutoMovieArchetypeBand.metres(
      0.026,
      0.026,
      `${DRINKWARE_BANDS_DATA_LONGNECK}: 26 mm crown finish`,
    ),
  },
  waterBottle: {
    height: AutoMovieArchetypeBand.metres(
      0.197,
      0.229,
      DRINKWARE_BANDS_DATA_PET,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.065,
      0.065,
      DRINKWARE_BANDS_DATA_PET,
    ),
    neckDiameter: AutoMovieArchetypeBand.metres(
      0.028,
      0.028,
      DRINKWARE_BANDS_DATA_PET,
    ),
    mass: kgDrinkwareBandsData(0.0225, 0.043, DRINKWARE_BANDS_DATA_PET, true),
  },
  wineBottle: {
    height: AutoMovieArchetypeBand.metres(
      0.2895,
      0.329,
      DRINKWARE_BANDS_DATA_BORDEAUX,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.0733,
      0.086,
      DRINKWARE_BANDS_DATA_BORDEAUX,
      true,
    ),
    neckDiameter: AutoMovieArchetypeBand.metres(
      0.029,
      0.031,
      "outer neck round the 18.5 mm bore Wikipedia's Wine bottle article states (https://en.wikipedia.org/wiki/Wine_bottle); the wall is an estimate",
      true,
    ),
    mass: kgDrinkwareBandsData(
      0.3,
      0.9,
      `${DRINKWARE_BANDS_DATA_BORDEAUX}; range of Wikipedia's Wine bottle article`,
      true,
    ),
  },
};
