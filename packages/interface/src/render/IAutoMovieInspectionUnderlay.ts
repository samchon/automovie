import type { IAutoMovieInspectionGrid } from "./IAutoMovieInspectionGrid";

/**
 * A reference image, such as a storyboard, plan or photo, an inspection picture
 * lays flat on the stage floor at a stated placement.
 *
 * The image is a reference the subject supplies by `name`. Seen from above with
 * x to the right and z down, its left and top edges lie at `min` and its right
 * and bottom edges at `max`, so a plan drawn to scale lands at its real size.
 * It is an inspection picture's reference only and never part of a delivered
 * frame.
 */
export interface IAutoMovieInspectionUnderlay {
  /** Name of the reference image among those the subject supplies. */
  name: string;

  /** Floor point under the image's top-left corner, world metres. */
  min: IAutoMovieInspectionGrid.IFloorPoint;

  /** Floor point under the image's bottom-right corner, world metres. */
  max: IAutoMovieInspectionGrid.IFloorPoint;

  /** World height of the floor the image lies on, metres. */
  y: number;

  /** Opacity of the image over the floor, in (0, 1]. */
  opacity: number;
}
