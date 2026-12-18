import type {
  IAutoMoviePlanarPoint,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

import type { IBuildingWallUse } from "./IBuildingWallUse";

/** A room on the centre lines of its walls. */
export interface IBuildingRoomPlan {
  /** Its id. */
  readonly id: string;

  /** Its area between the centre lines. */
  readonly region: IAutoMovieRegionTriangulation;

  /** The middle of the rectangle about its outline. */
  readonly middle: IAutoMoviePlanarPoint;

  /** The walls round its outer ring, then those round each hole. */
  readonly rings: readonly (readonly IBuildingWallUse[])[];
}
