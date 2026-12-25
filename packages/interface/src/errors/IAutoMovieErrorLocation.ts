import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Address available to a time-based inspection or overlay. */
export interface IAutoMovieErrorLocation {
  /** Name of the affected subject. */
  readonly subject?: string;

  /** Second on the film clock. */
  readonly filmTime?: number;

  /** Witness position in metres in the scene's world frame. */
  readonly point?: IAutoMovieVector3;
}
