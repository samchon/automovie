import type { IAutoMovieHumanSourceRealization } from "./IAutoMovieHumanSourceRealization";

/** A refused toe source with its realization diagnostics. */
export interface IAutoMovieHumanToePartSourceFailure extends IAutoMovieHumanSourceRealization {
  /** Discriminator of a refused source. */
  success: false;
  part: null;
  loft: null;
  view: null;
}
