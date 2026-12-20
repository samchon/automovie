import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { CAR_BANDS_DATA_J1100 } from "./CAR_BANDS_DATA_J1100";

/**
 * The bands of the classes that are passenger cars.
 */
export const CAR_BANDS_DATA_CAR: Readonly<
  Record<
    "seatHeight",
    IAutoMovieModelBand
  >
> = {
  seatHeight: AutoMovieArchetypeBand.metres(
    0.127,
    0.405,
    `${CAR_BANDS_DATA_J1100}: class A seat height H30, 127 to 405 mm`,
  ),
};
