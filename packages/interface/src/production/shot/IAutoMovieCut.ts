import type { IAutoMovieSequenceDisplay } from "../../cinematics/IAutoMovieSequenceDisplay";
import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";

/** Editorial validation of a cut and its source-shot requirements. */
export type IAutoMovieCut = IAutoMovieResult<IAutoMovieCut.IData, IAutoMovieConstraintError, null>;

export namespace IAutoMovieCut {
  /** Edited timeline ready for playback. */
  export interface IData {
    /** The cut list in the authored order. */
    sequence: IAutoMovieSequenceDisplay;

    /** Output seconds including trims, playback rates and transition overlaps. */
    runtime: number;
  }
}
