import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { CAR_BANDS_DATA_CAR } from "./CAR_BANDS_DATA_CAR";
import { CAR_BANDS_DATA_PICKUP } from "./CAR_BANDS_DATA_PICKUP";
import { CAR_BANDS_DATA_SHARED } from "./CAR_BANDS_DATA_SHARED";
import { CAR_BANDS_DATA_VAN } from "./CAR_BANDS_DATA_VAN";

/**
 * The band of each free dimension of a car, by class, with the source it was
 * read at; `AutoMovieArchetypeCar.BANDS` is this table. A class lacks the
 * dimensions of the parts it does not have: only the sedan and the hatchback
 * have a boot, only the van a sliding door and a cargo floor, only the pickup a
 * bed. A model's own figures are its read model's (`CAR_MODELS`), not bands;
 * each row owns its equipment measurements. */
export const CAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeCar.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeCar.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  hatchback: {
    ...CAR_BANDS_DATA_SHARED,
    ...CAR_BANDS_DATA_CAR,
  },
  sedan: {
    ...CAR_BANDS_DATA_SHARED,
    ...CAR_BANDS_DATA_CAR,
  },
  van: {
    ...CAR_BANDS_DATA_SHARED,
    steeringRatio: AutoMovieArchetypeBand.of(
      "",
      15.7,
      15.7,
      `${CAR_BANDS_DATA_VAN}: ratio 15.7:1`,
    ),
    sideDoorWidth: AutoMovieArchetypeBand.metres(
      1.03,
      1.03,
      `${CAR_BANDS_DATA_VAN}: side door aperture width`,
    ),
  },
  pickup: {
    ...CAR_BANDS_DATA_SHARED,
    length: AutoMovieArchetypeBand.metres(
      210.6 * AutoMovieArchetypeUnits.INCH,
      210.6 * AutoMovieArchetypeUnits.INCH,
      CAR_BANDS_DATA_PICKUP,
    ),
    width: AutoMovieArchetypeBand.metres(
      75.5 * AutoMovieArchetypeUnits.INCH,
      75.5 * AutoMovieArchetypeUnits.INCH,
      `${CAR_BANDS_DATA_PICKUP}: width excluding mirrors`,
    ),
    wheelbase: AutoMovieArchetypeBand.metres(
      128.7 * AutoMovieArchetypeUnits.INCH,
      128.7 * AutoMovieArchetypeUnits.INCH,
      CAR_BANDS_DATA_PICKUP,
    ),
    bedLength: AutoMovieArchetypeBand.metres(
      59.6 * AutoMovieArchetypeUnits.INCH,
      59.6 * AutoMovieArchetypeUnits.INCH,
      `${CAR_BANDS_DATA_PICKUP}: cargo bed length at floor`,
    ),
    bedWidth: AutoMovieArchetypeBand.metres(
      62.4 * AutoMovieArchetypeUnits.INCH,
      62.4 * AutoMovieArchetypeUnits.INCH,
      `${CAR_BANDS_DATA_PICKUP}: maximum width inside the box`,
    ),
  },
};
