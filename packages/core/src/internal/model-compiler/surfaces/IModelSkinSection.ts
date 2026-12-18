import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelOvalSize } from "../shapes/IModelOvalSize";

/** One oval section of a skin tube, placed in the model at rest. */
export interface IModelSkinSection extends IModelOvalSize {
  /** Its centre, metres. */
  readonly centre: IAutoMovieVector3;

  /** Its plane's normal; absent, the tube gives it. */
  readonly normal?: IAutoMovieVector3 | undefined;

  /** The parts its vertices follow. */
  readonly influences: readonly IAutoMovieModelShapeSkin.IInfluence[];
}
