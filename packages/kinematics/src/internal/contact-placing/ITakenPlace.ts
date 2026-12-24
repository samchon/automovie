import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPlanePoint } from "./IPlanePoint";

/** A convex part of a ground on which something else stands. */
export interface ITakenPlace {
  /** Its corners in the plane of the ground. */
  readonly outline: readonly IPlanePoint[];

  /** The statement that has set it there. */
  readonly by: IAutoMovieStagingOpponent;
}
