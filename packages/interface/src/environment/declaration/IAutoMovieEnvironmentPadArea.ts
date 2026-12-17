import type { IAutoMovieEnvironmentPadAreaEntry } from "./IAutoMovieEnvironmentPadAreaEntry";
import type { IAutoMovieEnvironmentPadAreaOutline } from "./IAutoMovieEnvironmentPadAreaOutline";

/** A pad's area: an outline, or the ground under a building. */
export type IAutoMovieEnvironmentPadArea =
  | IAutoMovieEnvironmentPadAreaOutline
  | IAutoMovieEnvironmentPadAreaEntry;
