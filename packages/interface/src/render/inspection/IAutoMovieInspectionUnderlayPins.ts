import type { IAutoMovieInspectionUnderlay } from "./IAutoMovieInspectionUnderlay";

/**
 * An image placed by two calibrated pins. Their distances fix metres per
 * pixel, `|floor1 - floor0| / |pixel1 - pixel0|`, and their directions the
 * turn about y, so the image keeps its aspect ratio and lands with pixel 0 on
 * floor point 0. The two pins differ in both image and floor.
 */
export interface IAutoMovieInspectionUnderlayPins
  extends IAutoMovieInspectionUnderlay.IBase {
  /** Discriminator of the pin form. */
  kind: "pins";

  /** The two pins, in the order written. */
  pins: [IAutoMovieInspectionUnderlay.IPin, IAutoMovieInspectionUnderlay.IPin];
}
