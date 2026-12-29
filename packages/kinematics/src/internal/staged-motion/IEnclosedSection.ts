import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";

/** What is known of a section once its solids are enclosed. */
export interface IEnclosedSection {
  /** The part in which no bound of an attitude was found, or `null`. */
  readonly failed: IAutoMovieMotionInterval | null;

  /** The rate of the map of each link at its begin and at its end, read from inside. */
  readonly rates: readonly (readonly [begin: Float64Array, end: Float64Array])[];

  /** Optional end-of-section link sweep, reusable as the next section's begin sweep across continuous knots. */
  readonly endSweep?: AutoMovieKinematicsTreeSweep.ISweep;
}
