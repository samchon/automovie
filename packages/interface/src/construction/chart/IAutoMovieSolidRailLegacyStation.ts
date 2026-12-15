import type { IAutoMovieSolidRailStation } from "./IAutoMovieSolidRailStation";

/** The earlier untagged spelling of a fixed station. */
export interface IAutoMovieSolidRailLegacyStation extends Omit<
  IAutoMovieSolidRailStation,
  "type"
> {
  /** Absent on the untagged spelling. */
  type?: undefined;
}
