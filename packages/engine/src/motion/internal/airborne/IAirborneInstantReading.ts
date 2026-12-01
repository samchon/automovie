import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

/*
 * A second's reading answered by an issued instant.
 */
export interface IAirborneInstantReading {
  type: "instant";

  /*
   * The issued instant.
   */
  instant: IAutoMovieIntegrateAirborneRotation.IInstant;
}
