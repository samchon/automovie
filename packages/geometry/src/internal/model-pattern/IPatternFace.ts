import type { IAutoMoviePlanarRegion } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

/** The flat face of an element in its own plane of X and Y, and the forms of any part of it. */
export interface IPatternFace {
  readonly region: IAutoMoviePlanarRegion;
  readonly build: (part: IAutoMoviePlanarRegion) => readonly IModelForm[];
}
