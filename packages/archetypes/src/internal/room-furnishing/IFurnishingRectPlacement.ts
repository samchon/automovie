import type {
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/**
 * A model placed in the room frame with its turned plan box.
 */
export interface IFurnishingRectPlacement {
  /**
   * The placed model.
   */
  model: IAutoMovieModel;

  /**
   * The model's measured rest box in its own frame, in metres.
   */
  bounds: IAutoMoviePropBox;

  /**
   * Model origin on X, in metres.
   */
  x: number;

  /**
   * Model origin on Y above the floor, in metres.
   */
  y: number;

  /**
   * Model origin on Z, in metres.
   */
  z: number;

  /**
   * Unit yaw used for both the box and the staged transform.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * Box of the turned model, translated into the room frame.
   */
  rect: IFurnishingRectRect;
}
