import type { IAutoMovieHumanHeadTapeStation } from "@automovie/interface";

/**
 * One numerical trial and the exact source used at that station.
 */
export interface IHumanHeadTapeSourceLocated {
  /**
   * Actual selected physical station, calibration mm.
   */
  station: number;

  /**
   * Present after numerical inversion; exact anchors request their own station
   * directly.
   */
  source?: IAutoMovieHumanHeadTapeStation.IPrepared;
}
