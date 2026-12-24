import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";

/** One computed body at the second that is read. Its arrays belong to this reading. */
export interface IPlacedBody {
  /** Its links in the world. */
  readonly links: AutoMovieKinematicsTreeSweep.ISweep;

  /** The value of each coordinate. */
  readonly values: Float64Array;

  /** The rate of each coordinate, or `null` when none was asked for. */
  readonly rates: Float64Array | null;
}
