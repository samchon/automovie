import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IEnvironmentRoomSide } from "../IEnvironmentRoomSide";

/** What a room's walls leave of its plan, the outer ring first and then holes. */
export interface IBuildingRoomFloor {
  /**
   * Its share of the slabs: to the centre line of a wall that it shares and to
   * the outer face of one outdoors. The shares of a storey neither overlap nor
   * leave a gap.
   */
  readonly slab: readonly (readonly IAutoMoviePlanarPoint[])[];

  /** The wall faces about its free floor, in the building's plan. */
  readonly sides: readonly (readonly IEnvironmentRoomSide[])[];
}
