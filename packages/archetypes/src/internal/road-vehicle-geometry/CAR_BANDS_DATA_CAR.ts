import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { CAR_BANDS_DATA_J1100 } from "./CAR_BANDS_DATA_J1100";
import { degCarBandsData } from "./degCarBandsData";

/**
 * The bands of the classes that are passenger cars.
 */
export const CAR_BANDS_DATA_CAR: Readonly<
  Record<
    "seatHeight" | "steeringRatio" | "bootSwing",
    IAutoMovieArchetypeBand
  >
> = {
  seatHeight: AutoMovieArchetypeBand.metres(
    0.127,
    0.405,
    `${CAR_BANDS_DATA_J1100}: class A seat height H30, 127 to 405 mm`,
  ),
  steeringRatio: AutoMovieArchetypeBand.of(
    "",
    12,
    20,
    "overall steering ratio of most passenger cars, 12:1 to 20:1 (Wikipedia, Steering ratio, https://en.wikipedia.org/wiki/Steering_ratio)",
    true,
  ),
  bootSwing: degCarBandsData(
    85,
    95,
    "a liftgate pivoting about 90 degrees about its horizontal hinge (US patents 6425205 and 6637157), seen in search results only; the band is that figure's neighbourhood",
    true,
  ),
};
