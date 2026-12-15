/** A part rail fixed at one station, accepted only in station mode. */
export interface IAutoMovieSolidRailStation {
  /** Discriminator of a fixed station. */
  type: "station";

  /**
   * Absolute part u-coordinate, usually physical station millimetres, toward
   * its kept side.
   */
  station: number;
}
