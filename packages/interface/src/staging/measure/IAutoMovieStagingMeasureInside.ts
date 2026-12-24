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

  /** The solids that bound the volume. A solid without an inside is refused. */
  readonly volume: IAutoMovieBodySet;
}
