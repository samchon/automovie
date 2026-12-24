import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";

/**
 * Metres that a group stays inside a volume: the least distance from its
 * surface to the wall, negative by the greatest length that stands out.
 */
export interface IAutoMovieStagingMeasureInside {
  /** The variant. */
  readonly type: "inside";

  /** What shall be inside. */
  readonly group: IAutoMovieBodySet;

  /**
   * The solids that bound the volume. An open surface has no inside, so with one of them
   * nothing is measured, and a finding names it.
   */
  readonly volume: IAutoMovieBodySet;
}
