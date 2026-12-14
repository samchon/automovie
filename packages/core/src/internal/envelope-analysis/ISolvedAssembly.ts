import type { IAutoMovieEnvelopeAssembly } from "@automovie/interface";

/*
 * One assembly solved for transmittance and interior surface temperature.
 */
export interface ISolvedAssembly {
  /*
   * Borrowed assembly whose layers and films were used.
   */
  assembly: IAutoMovieEnvelopeAssembly;

  /*
   * Reciprocal series resistance in W/(m2*K).
   */
  transmittance: number;

  /*
   * Dimensionless 1-U*Rsi factor, independent of air-temperature difference.
   */
  temperatureFactor: number;

  /*
   * Interior face temperature in degrees Celsius.
   */
  surface: number;
}
