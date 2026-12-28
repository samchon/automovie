import type { IAutoMovieTransform } from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";

/** A model in one state of its joints. */
export interface IModelPose extends ILinePose {
  /** Where the frame of a joint stands in the model, moved by the joint itself. */
  readonly joint: (id: string) => IAutoMovieTransform;
}
