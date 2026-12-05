import type { IAutoMovieHumanHeadTapeStation } from "@automovie/interface";

/**
 * An original plane residual and its same-trial numeric source.
 */
export interface IHumanHeadTapeSourceResidual {
  /**
   * Actual world-plane residual, calibration mm.
   */
  value: number;

  /**
   * Exact scalar/native station used to compute that residual.
   */
  source: IAutoMovieHumanHeadTapeStation.IPrepared;
}
