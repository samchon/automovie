import type { IAutoMoviePlantingMeshPlan } from "@automovie/interface";

import type { IKeptPlantingOrgan } from "./IKeptPlantingOrgan";
import type { IPlantingLimb } from "./IPlantingLimb";

/** A level counted and ready to fill. */
export interface IPreparedPlantingMesh {
  plan: IAutoMoviePlantingMeshPlan;
  limbs: IPlantingLimb[];

  /** One entry for each organ of the plant, in its order. */
  kept: IKeptPlantingOrgan[];
}
