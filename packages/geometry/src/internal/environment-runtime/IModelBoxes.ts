import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { IEnvironmentInput } from "./IEnvironmentInput";

/** The boxes of models at rest, each in the frame of its model and for reading only. */
export interface IModelBoxes {
  /** The box about one part. */
  boxOf(part: IAutoMovieModelPart): IAutoMovieModelProducts.IExtent;

  /**
   * The box about a whole model.
   *
   * @throws {RangeError} When the model draws nothing.
   */
  extent(model: IEnvironmentInput.IModel): IAutoMovieModelProducts.IExtent;
}
