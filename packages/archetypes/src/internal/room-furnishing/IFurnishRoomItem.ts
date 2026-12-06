import type { IAutoMovieModel, IAutoMoviePropBox } from "@automovie/interface";

/**
 * One prop prototype positioned in the repeated group.
 *
 * The rest bounds describe the model's occupied extents before the authored
 * yaw and translation. Their lower Y determines how far to lift the model's
 * origin from the floor.
 */
export interface IFurnishRoomItem {
  /**
   * Suffix appended to the group's role. Empty selects the group role.
   */
  role: string;

  /**
   * Renderable rigid model with its authored affordances.
   */
  model: IAutoMovieModel;

  /**
   * Measured model-local bounds, in metres.
   */
  bounds: IAutoMoviePropBox;

  /**
   * X metres in the group.
   */
  x: number;

  /**
   * Z metres in the group.
   */
  z: number;

  /**
   * Rotation about local +Y in degrees.
   */
  heading: number;
}
