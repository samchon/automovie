import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";
import type { ModelIssues } from "./ModelIssues";

/** A model in one state of its joints and channels. */
export interface IModelPose extends ILinePose {
  /** Where the frame of a joint stands in the model, moved by the joint itself. */
  readonly joint: (id: string) => IAutoMovieTransform;

  /**
   * The solids of a part by its drawing order, with the shape that its channel gives them
   * and still where the part rests. Equal shapes come as one array.
   *
   * @param issues Hears what a changed shape misses. Without it the first miss throws.
   */
  readonly solids: (
    index: number,
    issues?: ModelIssues,
  ) => readonly IAutoMoviePhysicalShape[];
}
