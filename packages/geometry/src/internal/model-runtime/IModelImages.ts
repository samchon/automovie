import type { IAutoMovieModelCoupling } from "@automovie/interface";

import type { IModelImage } from "./IModelImage";
import type { IModelMirror } from "./IModelMirror";

/** The mirrors of a model with the images that they make, by the ids of the images. */
export interface IModelImages {
  readonly mirrors: readonly IModelMirror[];
  readonly parts: ReadonlyMap<string, IModelImage>;
  /** Joints and sites. */
  readonly contacts: ReadonlyMap<string, IModelImage>;
  readonly couplings: ReadonlyMap<string, IModelImage & { source: IAutoMovieModelCoupling }>;
}
