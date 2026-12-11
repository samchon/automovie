import type { IAutoMovieSequence } from "../cinematics/IAutoMovieSequence";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../core/IAutoMovieResult";

/** Editorial validation of a cut and its source-shot requirements. */
export type IAutoMovieCut =
  | IAutoMovieResult.ISuccess<IAutoMovieCut.IData, IAutoMovieConstraintError>
  | IAutoMovieResult.IFailure<null, IAutoMovieConstraintError>;

export namespace IAutoMovieCut {
  /** Edited timeline ready for playback. */
  export interface IData {
    /** The cut list in the authored order. */
    sequence: IAutoMovieSequence;

    /** Output seconds including trims, playback rates and transition overlaps. */
    runtime: number;
  }
}
