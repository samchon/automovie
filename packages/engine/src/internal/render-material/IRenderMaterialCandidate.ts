import type { IAutoMovieMaterial } from "@automovie/interface";

/** One model's declaration of a material id. */
export interface IRenderMaterialCandidate {
  /** Id of the declaring model. */
  model: string;

  /** The declared material. */
  material: IAutoMovieMaterial;
}
