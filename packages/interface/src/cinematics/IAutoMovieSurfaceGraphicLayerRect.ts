import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieSurfaceGraphicLayer } from "./IAutoMovieSurfaceGraphicLayer";

/** A box filled with one colour. */
export interface IAutoMovieSurfaceGraphicLayerRect
  extends IAutoMovieSurfaceGraphicLayer.IBox {
  /** Discriminant. */
  kind: "rect";

  /** Linear fill colour; its alpha blends over what lies beneath. */
  color: IAutoMovieColor;
}
