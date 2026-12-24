import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time between two solved seconds that was halved for one miss. */
export interface IHalved extends IAutoMovieMotionInterval {
  /** What was missed there, for finding the same miss in one of its halves. */
  readonly key: string;

  /** How much was missed there before it was halved. */
  readonly missed: number;
}
