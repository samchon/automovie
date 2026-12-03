import type { IAutoMovieHumanSourceRealization } from "./IAutoMovieHumanSourceRealization";

/** A refused toe source with its realization diagnostics. */
export interface IAutoMovieHumanToePartSourceFailure extends IAutoMovieHumanSourceRealization {
  /** Discriminator of a refused source. */
  success: false;
  /** No view part: the source was refused. */
  part: null;

  /** No loft: the source was refused. */
  loft: null;

  /** No view record: the source was refused. */
  view: null;
}
