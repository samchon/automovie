import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuantity,
} from "@automovie/interface";

import type { ISourceQuestion } from "./ISourceQuestion";

/** One limit of a rig with what has to be read for it. */
export interface IAskedLimit {
  /** Coordinate, coupling, carrier, end, link or site that has it. */
  readonly part: string;

  /** Name of the field that states it. */
  readonly field: string;
  readonly limit: IAutoMovieQuantity;

  /** Which direction of it is asked, or `null` for the whole. */
  readonly direction: string | null;

  /** Whether one of its questions is enough. Else all of them have to be kept. */
  readonly any: boolean;

  /** Seconds in which it is not asked, because the author stated what happens there. */
  readonly without: readonly IAutoMovieMotionInterval[];

  /** Seconds at which its tolerance changes, so that no question reaches over one of them. */
  readonly cuts: readonly number[];

  /** Whether a bound over the whole motion already shows that it is kept, so that nothing has to be read. */
  readonly kept: boolean;

  /** Prepare what is read over a time in which the body exists, between two of the cuts. */
  readonly ask: (
    interval: IAutoMovieMotionInterval,
  ) => readonly ISourceQuestion[];
}
