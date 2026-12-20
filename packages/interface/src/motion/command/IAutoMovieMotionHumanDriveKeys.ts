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
   * Travels in time order. Hold the entered position until the first key
   * and keep the last. Interpolate the unwrapped values with continuous
   * rates, staying between each pair of travels. Stop at holds, reversals
   * and explicit stops. For an interior pass use the time-weighted harmonic
   * mean of adjacent secants (PCHIP).
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieMotionHumanDriveKey<Instant>[];
}
