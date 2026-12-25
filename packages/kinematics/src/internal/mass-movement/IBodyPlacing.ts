import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";

/** The links of bodies in the world at one second. */
export interface IBodyPlacing {
  /** Those of a body where its movement has it, or where it stands when it is fixed. */
  readonly now: (
    body: number,
  ) => IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep>;

  /** Those of a body where it begins. */
  readonly begun: (
    body: number,
  ) => IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep>;
}
