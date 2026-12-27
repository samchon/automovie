import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ISection } from "./ISection";

/** One computed body at the second that is read. Its arrays belong to this reading. */
export interface IPlacedBody {
  /** The new section for a body entering at a held moment read from the left. */
  readonly entered?: ISection;

  /** Its links in the world. */
  readonly links: AutoMovieKinematicsTreeSweep.ISweep;

  /** The value of each coordinate. */
  readonly values: Float64Array;

  /** The rate of each coordinate, or `null` when none was asked for. */
  readonly rates: Float64Array | null;
}
