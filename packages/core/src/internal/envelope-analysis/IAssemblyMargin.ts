import type { IAutoMovieEnvelopeAssembly } from "@automovie/interface";

/*
 * One assembly's interior surface margin over the indoor dew point.
 */
export interface IAssemblyMargin {
  /*
   * Borrowed assembly receiving the margin sample.
   */
  assembly: IAutoMovieEnvelopeAssembly;

  /*
   * Interior face temperature minus indoor dew point, in kelvins.
   */
  margin: number;
}
