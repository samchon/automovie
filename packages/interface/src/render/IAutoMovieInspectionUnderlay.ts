import type { IAutoMovieInspectionGrid } from "./IAutoMovieInspectionGrid";

/**
 * A reference image, such as a storyboard, plan or photo, an inspection picture
 * lays flat on the stage floor at a stated placement.
 *
 * The image is a reference the subject supplies by `name`. Its placement takes
 * one of two forms, both read in the top view with x to the right and z down,
 * which keeps the image's own handedness:
 *
 * - `corners` names the floor points under the image's top-left and bottom-right
 *   corners, an axis-aligned rectangle that must keep the image's own aspect
 *   ratio;
 * - `pins` pairs two pixels of the image with the floor points they show, such as
 *   the two ends of a scale bar or two door jambs, which fix its scale and
 *   turn.
 *
 * It is an inspection picture's reference only and never part of a delivered
 * frame.
 */
export type IAutoMovieInspectionUnderlay =
  | IAutoMovieInspectionUnderlay.ICorners
  | IAutoMovieInspectionUnderlay.IPins;

/** Named shapes of `IAutoMovieInspectionUnderlay`. */
export namespace IAutoMovieInspectionUnderlay {
  /** What every placement form holds. */
  export interface IBase {
    /** Name of the reference image among those the subject supplies. */
    name: string;

    /** World height of the floor the image lies on, metres. */
    y: number;

    /** Opacity of the image over the floor, in (0, 1]. */
    opacity: number;
  }

  /**
   * An image laid unturned over a floor rectangle, its left and top edges at
   * `min` and its right and bottom edges at `max`. The rectangle's width over
   * its depth must match the image's width over its height within 1%, so the
   * image is never stretched.
   */
  export interface ICorners extends IBase {
    /** Discriminator of the corner form. */
    kind: "corners";

    /** Floor point under the image's top-left corner, world metres. */
    min: IAutoMovieInspectionGrid.IFloorPoint;

    /** Floor point under the image's bottom-right corner, world metres. */
    max: IAutoMovieInspectionGrid.IFloorPoint;
  }

  /**
   * An image placed by two calibrated pins. Their distances fix metres per
   * pixel, `|floor1 - floor0| / |pixel1 - pixel0|`, and their directions the
   * turn about y, so the image keeps its aspect ratio and lands with pixel 0 on
   * floor point 0. The two pins differ in both image and floor.
   */
  export interface IPins extends IBase {
    /** Discriminator of the pin form. */
    kind: "pins";

    /** The two pins, in the order written. */
    pins: [IPin, IPin];
  }

  /** One image pixel and the floor point it shows. */
  export interface IPin {
    /** The pixel, counted from the image's top-left corner. */
    pixel: IPixel;

    /** The world floor point under that pixel, metres. */
    floor: IAutoMovieInspectionGrid.IFloorPoint;
  }

  /** A position in an image, pixels from its top-left corner. */
  export interface IPixel {
    /** Pixels to the right of the left edge. */
    u: number;

    /** Pixels down from the top edge. */
    v: number;
  }
}
