import type { IAutoMovieSequence } from "../cinematics/IAutoMovieSequence";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieValidation } from "../validation/IAutoMovieValidation";

/** Editorial validation of a cut and its source-shot requirements. */
export type IAutoMovieCut = IAutoMovieValidation<
  IAutoMovieCut.IData,
  IAutoMovieConstraintError
>;

export namespace IAutoMovieCut {
  /** Edited timeline ready for playback. */
  export interface IData {
    /** The cut list in the authored order. */
    sequence: IAutoMovieSequence;

    /** Output seconds including trims, playback rates and transition overlaps. */
    runtime: number;
  }
}
