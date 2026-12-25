import type { ITimingReach } from "./ITimingReach";

/**
 * The squared rate of a parameter over the parameter itself, linear between places.
 *
 * The acceleration of the parameter is then constant in each cell, and the parameter is
 * exactly a quadratic of the time there.
 */
export interface ITimingProfile {
  /** Rising places. */
  readonly places: readonly number[];

  /** Squared change of the parameter per second at each place. */
  readonly squares: readonly number[];

  /** The limit that decides each cell, or `null` when none is reached. The first one names what makes the way slow. */
  readonly reached: readonly (Pick<ITimingReach, "track" | "by"> | null)[];
}
