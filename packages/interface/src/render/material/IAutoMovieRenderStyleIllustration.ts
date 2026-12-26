import type { IAutoMovieColor } from "../../color/IAutoMovieColor";

/**
 * Illustration on one lit material in cartoon beauty. The texture filter
 * precedes lighting or a MatCap. Posterization then precedes the palette,
 * cross-hatching, screen dots and the scene's final outlines. All operations
 * use linear RGB and keep the material's coverage. Omit an operation to skip it.
 * Glass with transmission and unlit materials keep their physical appearance.
 */
export interface IAutoMovieRenderStyleIllustration {
  /**
   * Image id of a sphere lit as the surface should appear. Its RGB multiplies
   * the textured base in place of scene lighting. Emission is added as usual.
   * The image centre faces the camera. View normals pointing right and up
   * sample the right and top edges. File row zero is at the top. The renderer
   * decodes sRGB once and ignores alpha. A missing image leaves the scene
   * lighting in place and reports a texture fault. No mesh UVs are required.
   */
  matcap?: string;

  /**
   * Radius of the texture filter and shadow smoothing in line widths.
   * Omission inherits the scene's detail. Zero samples the base texture
   * directly on surfaces and flat forms.
   *
   * @minimum 0
   * @maximum 8
   */
  detail?: number;

  /**
   * Number of equally spaced levels from black to white on each channel.
   * Each channel takes the nearest level, rounding halfway values up.
   *
   * @type uint32
   * @minimum 2
   */
  levels?: number;

  /**
   * Colours in equal intervals of linear luminance from black to white.
   * An exact boundary takes the higher colour. A single colour gives a
   * flat fill. The colours' alpha values have no effect.
   *
   * @minItems 1
   * @maxItems 8
   */
  palette?: readonly IAutoMovieColor[];

  /**
   * Two perpendicular sets of strokes fixed to mesh UV0. A mesh without
   * these coordinates draws without strokes and reports a fault.
   * Each set covers its stated share times one minus the painted luminance.
   */
  hatch?: IAutoMovieRenderStyleIllustration.IPattern;

  /** A square grid of diamond dots anchored at the full image's top left. */
  dots?: IAutoMovieRenderStyleIllustration.IPattern;
}

/** Coordinates and paint shared by both patterns. */
export namespace IAutoMovieRenderStyleIllustration {
  /** Pattern dimensions before pixel filtering. */
  export interface IPattern {
    /**
     * Distance between repeats in UV units for hatching or fractions of
     * full output height for dots. Cropping preserves the full grid.
     *
     * @exclusiveMinimum 0
     */
    spacing: number;

    /** Degrees from +U towards +V on a mesh or from right towards down in print. */
    angleDeg: number;

    /**
     * Area fraction covered by dots or the maximum per set of strokes.
     *
     * @minimum 0
     * @maximum 1
     */
    coverage: number;

    /** Linear RGB of the marks. Alpha is ignored. Omission gives black. */
    color?: IAutoMovieColor;
  }
}
