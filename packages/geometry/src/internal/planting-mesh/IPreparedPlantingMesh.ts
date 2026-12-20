import type { IAutoMoviePlantingMeshPlan, IAutoMovieMesh } from "@automovie/interface";
import type { IPlantingLimb } from "./IPlantingLimb";
import type { IKeptPlantingLeaves } from "./IKeptPlantingLeaves";

/** A level counted and ready to fill. */
export interface IPreparedPlantingMesh {
  plan: IAutoMoviePlantingMeshPlan;
  limbs: IPlantingLimb[];
  kept: IKeptPlantingLeaves;
  leaf: IAutoMovieMesh;
}
