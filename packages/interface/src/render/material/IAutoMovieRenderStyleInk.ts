import type { IAutoMovieColor } from "../../color/IAutoMovieColor";

/**
 * Lines of a material in cartoon beauty.
 *
 * A visible edge takes the nearer surface's ink. At equal depth the last
 * visible primitive in scene and group order wins. Each omitted switch is on.
 * A form that draws no lines and a scene with a null line still draw none.
 */
export interface IAutoMovieRenderStyleInk {
  /** Outline against empty space, including the rim of a mass. */
  silhouette?: boolean;

  /** Steps in depth, including one surface seen in front of another. */
  depth?: boolean;

  /** Turns of a continuous surface beyond the scene's crease angle. */
  crease?: boolean;

  /** Linear RGB multiplier in [0, 1]. Alpha is ignored. Omit for the scene's ink. */
  color?: IAutoMovieColor;

  /**
   * Multiplier of the screen width before the metre cap. The result stays
   * within the scene line's upper bound of 2% of the full picture height.
   *
   * @exclusiveMinimum 0
   * @default 1
   */
  widthScale?: number;
}
