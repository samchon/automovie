import type { IPayStationHead } from "./IPayStationHead";

/**
 * A pay station's head on its body, metres: the StradaPAL's 90 mm spacer and
 * its 475 x 226 x 379 mm top.
 */
export const PAY_STATION_HEAD: Readonly<IPayStationHead> = {
  spacer: 0.09,
  width: 0.475,
  height: 0.226,
  depth: 0.379,
};
