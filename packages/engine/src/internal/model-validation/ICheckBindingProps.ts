import {
  IAutoMovieMaterial,
  IAutoMovieModelPart,
  IAutoMovieTextureReference,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import type { ISurfaceSpan } from "./ISurfaceSpan";

export interface ICheckBindingProps {
  binding: IAutoMovieTextureReference;

  /**
   * The slot's path under the material, such as `overlays[0].baseColorTexture`.
   */
  slot: string;
  span: ISurfaceSpan;
  part: IAutoMovieModelPart;
  material: IAutoMovieMaterial;
  path: string;
  out: IAutoMovieViolationCollector;
}
