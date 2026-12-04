import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";

import type { ITowedSample } from "./ITowedSample";

/**
 * A towed trailer's ride. Besides the full sample of `at`, it can read just
 * the contacts asked for at any second.
 */
export interface ITowedRide<
  Id extends string,
  Dimension extends string,
> extends AutoMovieArchetypeRide.IRide<Id, Dimension> {
  /**
   * The tow at one second, solved once and shared by every contact and line
   * read from it.
   *
   * @param seconds The film second.
   * @returns The sample.
   */
  geometry(seconds: number): ITowedSample<Id>;
}
