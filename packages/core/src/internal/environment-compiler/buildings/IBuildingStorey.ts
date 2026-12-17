import type { IAutoMovieRegionTriangulation } from "@automovie/interface";

import type { IBuildingOpening } from "./IBuildingOpening";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWallSpan } from "./IBuildingWallSpan";

/** A storey whose walls are joined and cut. */
export interface IBuildingStorey {
  /** Its id. */
  readonly id: string;

  /** Height of its floor in the building, metres. */
  readonly elevation: number;

  /** Clear height, metres. */
  readonly height: number;

  /** Its rooms and walls. */
  readonly plan: IBuildingStoreyPlan;

  /** The stretch and the ends of each wall. */
  readonly spans: readonly IBuildingWallSpan[];

  /** Its openings. */
  readonly openings: readonly IBuildingOpening[];

  /** The areas of each room's floor that the flights from below leave. */
  readonly floors: readonly (readonly IAutoMovieRegionTriangulation[])[];
}
