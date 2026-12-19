import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { CAR_BANDS_DATA_J1100 } from "./CAR_BANDS_DATA_J1100";

/**
 * The seat height of the light commercial classes, read with the passenger-car
 * band.
 */
export const CAR_BANDS_DATA_COMMERCIAL_SEAT: IAutoMovieModelBand =
  AutoMovieArchetypeBand.metres(
    0.127,
    0.405,
    `${CAR_BANDS_DATA_J1100}: class A seat height H30, 127 to 405 mm, applied to a light commercial vehicle until the standard's class B values are read`,
    true,
  );
