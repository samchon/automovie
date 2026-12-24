import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrameDerived } from "@automovie/interface";

/** A frame of another movement than the played one, with the time in which it is read. */
export interface IBaseRead {
  /** The frame, whose rule is `base`. */
  readonly frame: IAutoMovieResolvedFrameDerived;

  /** From the first second at which something reads it to the last one. */
  readonly interval: IAutoMovieMotionInterval;

  /** Place in the staging of the first that reads it. */
  readonly segments: readonly (string | number)[];
}
