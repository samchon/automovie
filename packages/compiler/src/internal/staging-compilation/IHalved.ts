import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time between two solved seconds that was divided for one miss. */
export interface IHalved extends IAutoMovieMotionInterval {
  /** What was missed there, for finding the same miss in one of its parts. */
  readonly key: string;

  /** How much was missed there before it was divided. */
  readonly missed: number;

  /** Whether the new solve stands where most was missed, so that its answer speaks of that place. */
  readonly solves: boolean;
}
