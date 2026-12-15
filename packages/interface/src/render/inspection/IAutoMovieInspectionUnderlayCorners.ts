import type { IAutoMovieInspectionGrid } from "./IAutoMovieInspectionGrid";
import type { IAutoMovieInspectionUnderlay } from "./IAutoMovieInspectionUnderlay";

/**
 * An image laid unturned over a floor rectangle, its left and top edges at
 * `min` and its right and bottom edges at `max`. The rectangle's width over
 * its depth must match the image's width over its height within 1%, so the
 * image is never stretched.
 */
export interface IAutoMovieInspectionUnderlayCorners
  extends IAutoMovieInspectionUnderlay.IBase {
  /** Discriminator of the corner form. */
  kind: "corners";

  /** Floor point under the image's top-left corner, world metres. */
  min: IAutoMovieInspectionGrid.IFloorPoint;

  /** Floor point under the image's bottom-right corner, world metres. */
  max: IAutoMovieInspectionGrid.IFloorPoint;
}
