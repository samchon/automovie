import type { IAutoMovieRigRange } from "@automovie/interface";

/** What a measured border allows around one swing of a ball. */
export interface IBorderRoom {
  /** Angles from the pole that the swings around it have, degrees. */
  readonly angle: IAutoMovieRigRange;

  /** The greatest angles that the border allows at their azimuths, degrees. */
  readonly most: IAutoMovieRigRange;
}
