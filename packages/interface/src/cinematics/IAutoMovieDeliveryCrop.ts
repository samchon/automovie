/**
 * One portable window inside the uncropped delivery gate.
 *
 * Coordinates are normalized pixel-edge positions with a top-left origin.
 * `left` and `top` are inclusive clipping boundaries, as are exact contacts
 * with `right` and `bottom`; geometry outside those closed boundaries is not
 * delivered. The selected window is projected back onto the complete output
 * raster, so the same crop remains exact across final, proxy, and diagnostic
 * resolutions. `AutoMovieCoreProjection.resolveAutoMovieDeliveryCrop` throws
 * a `RangeError` for a malformed window instead of clamping it.
 */
export interface IAutoMovieDeliveryCrop {
  /**
   * Left edge in `[0, 1)`, measured from the uncropped gate's left edge.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  left: number;

  /**
   * Top edge in `[0, 1)`, measured from the uncropped gate's top edge.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  top: number;

  /**
   * Right edge strictly beyond `left`, measured from the uncropped gate's left edge.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  right: number;

  /**
   * Bottom edge strictly beyond `top`, measured from the uncropped gate's top edge.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  bottom: number;
}
