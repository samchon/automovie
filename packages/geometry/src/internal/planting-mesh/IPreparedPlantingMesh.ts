import type {
  IAutoMovieMesh,
  IAutoMoviePlantingMeshPlan,
} from "@automovie/interface";

import type { IKeptPlantingLeaves } from "./IKeptPlantingLeaves";
import type { IPlantingLimb } from "./IPlantingLimb";

/** A level counted and ready to fill. */
export interface IPreparedPlantingMesh {
  plan: IAutoMoviePlantingMeshPlan;
  limbs: IPlantingLimb[];
  kept: IKeptPlantingLeaves;
  leaf: IAutoMovieMesh;
}
