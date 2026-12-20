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
   * Finite signed travel per cycle in degrees or metres. Add this amount
   * times the zero-based pass to local numeric travels and times count
   * minus one to following numeric travels. Leave earlier keys and absolute
   * rest targets unchanged. Omission repeats the same travels. Requires a
   * bound cycle with at least one local key.
   */
  readonly advance?: number;

  /**
   * The travels it passes, in time order. It rests where the action is entered
   * until the first of them and keeps the last.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieMotionHumanDriveKey<Instant>[];
}
