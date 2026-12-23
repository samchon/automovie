import type { IAutoMovieColor } from "../../color/IAutoMovieColor";
import type { IAutoMovieRenderStyleLine } from "./IAutoMovieRenderStyleLine";

/**
 * Draw a scene like a comic: flat colour in a few steps of light, a tinted
 * shadow and a line around every form.
 */
export interface IAutoMovieRenderStyleCartoon {
  /** Discriminates the cartoon style. */
  type: "cartoon";

  /**
   * Steps of light on a surface: shadow and light, or a brighter step on the
   * parts that face the light as well.
   */
  steps: 2 | 3;

  /**
   * What a shadow multiplies the lit colour by. White draws no shadow. Alpha is
   * ignored.
   */
  shadow: IAutoMovieColor;

  /** The outline, or null for none. */
  line: IAutoMovieRenderStyleLine | null;
}
