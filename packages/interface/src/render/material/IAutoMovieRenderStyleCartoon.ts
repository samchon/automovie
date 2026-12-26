import type { IAutoMovieColor } from "../../color/IAutoMovieColor";
import type { IAutoMovieRenderStyleBands } from "./IAutoMovieRenderStyleBands";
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
   * Cosine of the angle between a surface and its key light at which the light
   * turns into shade. Zero shades only what is turned away.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   * @default 0.12
   */
  edge?: number;

  /**
   * The same cosine from which the brighter of three steps begins, above `edge`.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   * @default 0.62
   */
  bright?: number;

  /**
   * Radius under which paint, shadows and locks of a mass lose their shape, in
   * widths of the line on the subject, so that no patch is finer than the lines
   * beside it. A style without a line takes one of 0.002 of the picture's height.
   *
   * @minimum 0
   * @maximum 8
   * @default 2
   */
  detail?: number;

  /**
   * What a shadow multiplies the lit colour by. White draws no shadow. Alpha is
   * ignored.
   */
  shadow: IAutoMovieColor;

  /** Custom diffuse stops and accents, inherited by each lit material. */
  bands?: IAutoMovieRenderStyleBands;

  /** The outline, or null for none. */
  line: IAutoMovieRenderStyleLine | null;
}
