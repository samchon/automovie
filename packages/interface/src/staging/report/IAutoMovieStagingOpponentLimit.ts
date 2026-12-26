import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/** A limit of a rig. */
export interface IAutoMovieStagingOpponentLimit {
  /** The variant. */
  readonly type: "limit";

  /** The body. */
  readonly body: string;

  /** Coordinate, coupling, carrier, end, link or site whose limit is met. */
  readonly part: string;

  /** Name of the field that states the limit. */
  readonly field: string;

  /** The limit. */
  readonly limit: IAutoMovieQuantity;

  /** What is asked of it at the least, in the unit of the limit. Absent, it is not known. */
  readonly asked?: IAutoMovieQuantity;
}
