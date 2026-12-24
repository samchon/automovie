import type { IAutoMovieMotionHumanDriveKey } from "./IAutoMovieMotionHumanDriveKey";

/**
 * Travel of one prop articulation on the action clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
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
   * Travels in time order. Hold the entered position through the first key.
   * Its travel must be zero, or `rest` if already at the articulation's
   * own zero. Hold the last value. Interpolate unwrapped values with continuous
   * rates, staying between each pair of travels. Stop at holds, reversals
   * and explicit stops. For an interior pass use the time-weighted harmonic
   * mean of adjacent secants (PCHIP).
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieMotionHumanDriveKey<Instant>[];
}
