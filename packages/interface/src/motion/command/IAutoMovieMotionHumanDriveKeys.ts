import type { IAutoMovieMotionHumanDriveKey } from "./IAutoMovieMotionHumanDriveKey";

/** Travel of one prop articulation on the action clock. */
export interface IAutoMovieMotionHumanDriveKeys<
  Instant extends string = string,
> {
  /** Subject identifier of the driven prop. */
  readonly prop: string;

  /** Articulation on that prop. */
  readonly articulation: string;

  /**
   * The travels it passes, in time order. It rests where the action is entered
   * until the first of them and keeps the last.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieMotionHumanDriveKey<Instant>[];
}
