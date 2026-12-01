import type { IAutoMovieSurfaceGraphicLayer } from "./IAutoMovieSurfaceGraphicLayer";

/**
 * A fixed still image fitted into the box.
 *
 * The asset id resolves against the images the prop's model carries first,
 * then against the project's assets, as material texture bindings do; a
 * project asset records the `surface-graphic` consumer whose id is the shot
 * id. Pixels are sRGB-encoded and decoded to linear before emission applies.
 */
export interface IAutoMovieSurfaceGraphicLayerImage
  extends IAutoMovieSurfaceGraphicLayer.IBox {
  /** Discriminant. */
  kind: "image";

  /** Image id a model carries, or a project asset path. */
  asset: string;

  /**
   * How the image meets the box: `contain` shows all of it at its own aspect,
   * centred, leaving the rest of the box empty; `cover` fills the box at its
   * own aspect, centred, cropping what overflows; `stretch` fills the box and
   * changes its aspect.
   */
  fit: "contain" | "cover" | "stretch";
}
