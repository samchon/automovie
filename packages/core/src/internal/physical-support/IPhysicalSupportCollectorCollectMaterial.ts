import type { IAutoMoviePhysicalMaterial } from "@automovie/interface";

/** One material and its friction against the floor's. */
export interface IPhysicalSupportCollectorCollectMaterial {
  material: IAutoMoviePhysicalMaterial;
  friction: number;
}
