import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";

/** A line one performer speaks, placed on the film clock. */
export interface ISpokenLine {
  readonly performer: string;
  readonly speech: Context.IData<IAutoMovieMotionSpeechLine>;

  /** The film second its first range begins. */
  readonly start: number;

  /** The film second the voice stops: the line's own end, or its action's. */
  readonly end: number;

  /** Where it is declared, for its findings. */
  readonly path: readonly (string | number)[];
}
