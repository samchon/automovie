import type { IAutoMovieMotionScalarKey } from "./IAutoMovieMotionScalarKey";

/** Travel of one prop articulation on the current action clock. */
export interface IAutoMovieMotionHumanDriveKeys {
  /** Subject identifier of the driven prop. */
  readonly prop: string;

  /** Articulation on that prop. */
  readonly articulation: string;

  /**
   * Keys in strictly increasing action-local seconds.
   *
   * Values are unwrapped degrees for turns and metres for translations.
   * Velocity keys use the same unit per second.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieMotionScalarKey[];
}
