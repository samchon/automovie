import type { IAutoMovieSurfaceGraphicLayer } from "./IAutoMovieSurfaceGraphicLayer";

/**
 * Another staged camera's live view shown in the box, as a CCTV monitor, a
 * camera's rear screen or a video call shows one.
 *
 * Before each frame `render` draws the scene at the same scene time from
 * `camera` into the layer's own colour target, `pixels` high and as wide as
 * the box's aspect on the face, and shows it under the graphic's emission.
 * Under the film's optics the feed is exposed, tone-mapped and graded as the
 * film is, so the screen shows a monitor's picture whose white emits the
 * graphic's `luminance`. A feed's own render draws every feed layer as its
 * graphic's background, so a screen never shows a view of itself and the feed
 * stays one level deep. `engine` admission refuses a camera the scene does
 * not stage, the shot's own camera, and a `pixels` value that is not a
 * positive integer. The renderer's own largest texture edge is the only upper
 * limit.
 */
export interface IAutoMovieSurfaceGraphicLayerFeed
  extends IAutoMovieSurfaceGraphicLayer.IBox {
  /** Discriminant. */
  kind: "feed";

  /** Id of a camera in the shot's scene other than the shot's own camera. */
  camera: string;

  /**
   * The feed's height in pixels, a positive integer.
   *
   * @minimum 1
   * @multipleOf 1
   */
  pixels: number;
}
