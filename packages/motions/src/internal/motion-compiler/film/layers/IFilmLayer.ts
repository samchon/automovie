import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** What lays tracks over a person's actions inside a window. */
export interface IFilmLayer {
  /** Its name, which keys its draws. */
  readonly name: string;

  /** The channels it writes. */
  readonly channels: readonly AutoMovieMotionHumanChannel[];

  /** Its tracks on film seconds. */
  prepare(
    context: IAutoMovieMotionHumanLayer.IContext,
    window: IAutoMovieMotionHumanLayer.IWindow,
  ): IAutoMovieMotionHumanPreparedPart;
}
