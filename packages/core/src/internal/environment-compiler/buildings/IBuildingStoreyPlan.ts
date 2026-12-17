import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IBuildingRoomPlan } from "./IBuildingRoomPlan";
import type { IBuildingWall } from "./IBuildingWall";

/** The rooms of a storey and the walls they share, on one plan. */
export interface IBuildingStoreyPlan {
  /** Corners where walls end, each once. */
  readonly points: readonly IAutoMoviePlanarPoint[];

  /** The walls, each once for the two sides it has. */
  readonly walls: readonly IBuildingWall[];

  /** The rooms in stated order. */
  readonly rooms: readonly IBuildingRoomPlan[];
}
