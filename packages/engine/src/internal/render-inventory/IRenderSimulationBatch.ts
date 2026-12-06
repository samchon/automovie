import type { IAutoMovieRenderPrototypeCost } from "@automovie/interface";

/** One planting batch the simulation phase measures. */
export interface IRenderSimulationBatch {
  part: string;
  instances: number;
  material: string | null;
  cost: IAutoMovieRenderPrototypeCost | null;
}
