import type { IAutoMovieMaterial } from "@automovie/interface";

/** A material id that names one definition. */
export interface IRenderMaterialResolved {
  success: true;

  /** The definition every declaration repeats. */
  material: IAutoMovieMaterial;
}
