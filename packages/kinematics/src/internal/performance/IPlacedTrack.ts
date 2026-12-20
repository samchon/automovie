import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCurve,
  IAutoMovieMotionHold,
} from "@automovie/interface";

/** A selected channel retains its interpolation support even after a cut. */
export interface IPlacedTrack {
  readonly performer: string;
  readonly action: string;
  readonly start: number;
  readonly end: number;
  readonly stop: number;
  readonly command: Context.IData<IAutoMovieMotionCurve | IAutoMovieMotionHold>;
}
