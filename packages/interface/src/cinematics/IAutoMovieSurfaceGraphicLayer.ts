import type { IAutoMovieSurfaceGraphicLayerFeed } from "./IAutoMovieSurfaceGraphicLayerFeed";
import type { IAutoMovieSurfaceGraphicLayerFootage } from "./IAutoMovieSurfaceGraphicLayerFootage";
import type { IAutoMovieSurfaceGraphicLayerImage } from "./IAutoMovieSurfaceGraphicLayerImage";
import type { IAutoMovieSurfaceGraphicLayerRect } from "./IAutoMovieSurfaceGraphicLayerRect";
import type { IAutoMovieSurfaceGraphicLayerShot } from "./IAutoMovieSurfaceGraphicLayerShot";
import type { IAutoMovieSurfaceGraphicLayerText } from "./IAutoMovieSurfaceGraphicLayerText";

/**
 * One layer of a surface graphic, placed by its box on the face.
 *
 * The box is in face fractions: `x` and `y` measure from the face's top-left
 * corner, `x` toward the reader's right and `y` toward the face's bottom, and
 * `width` and `height` extend the box the same ways. Each is finite, `x` and
 * `y` are at least 0, `width` and `height` are positive, and neither the sum of
 * `x` and `width` nor the sum of `y` and `height` exceeds 1. The face's right
 * and top come from the surface's reading frame, so a layout is never mirrored
 * or flipped.
 */
export type IAutoMovieSurfaceGraphicLayer =
  | IAutoMovieSurfaceGraphicLayerRect
  | IAutoMovieSurfaceGraphicLayerImage
  | IAutoMovieSurfaceGraphicLayerText
  | IAutoMovieSurfaceGraphicLayerFeed
  | IAutoMovieSurfaceGraphicLayerShot
  | IAutoMovieSurfaceGraphicLayerFootage;

/** The closed layer kinds a surface graphic draws. */
export namespace IAutoMovieSurfaceGraphicLayer {
  /** The box every layer occupies, in face fractions from the top-left corner. */
  export interface IBox {
    /** Left edge, a fraction of the face's width from its left edge. */
    x: number;

    /** Top edge, a fraction of the face's height from its top edge. */
    y: number;

    /**
     * Box width, a positive fraction of the face's width.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Box height, a positive fraction of the face's height.
     *
     * @exclusiveMinimum 0
     */
    height: number;
  }
}
