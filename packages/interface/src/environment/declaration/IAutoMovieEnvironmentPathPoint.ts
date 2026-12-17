import type { IAutoMovieEnvironmentPathPointAnchor } from "./IAutoMovieEnvironmentPathPointAnchor";
import type { IAutoMovieEnvironmentPathPointLocal } from "./IAutoMovieEnvironmentPathPointLocal";

/** A point of a path: on the terrain's plan, or at another entry's anchor. */
export type IAutoMovieEnvironmentPathPoint =
  | IAutoMovieEnvironmentPathPointLocal
  | IAutoMovieEnvironmentPathPointAnchor;
