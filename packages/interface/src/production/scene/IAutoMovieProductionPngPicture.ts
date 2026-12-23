import type { AutoMovieProductionPngColor } from "./AutoMovieProductionPngColor";

/** Parser-observed PNG picture facts after datastream framing and image decode. */
export interface IAutoMovieProductionPngPicture {
  /** Decoded pixel width. */
  width: number;

  /** Decoded pixel height. */
  height: number;

  /** Decoded sample precision. */
  bitDepth: number;

  /** Decoded channel population. */
  color: AutoMovieProductionPngColor;

  /** Decoded alpha relation. */
  alpha: "none" | "straight";

  /** Decoded scan organization. */
  interlace: "none" | "adam7";

  /** Color meaning explicitly carried by the datastream. */
  colorSpace: "srgb" | "icc" | "cicp" | "gamma" | "unidentified";

  /**
   * The encoding gamma the datastream states: 1 for linear light, about 0.45455
   * beside sRGB. Absent when it states none.
   */
  gamma?: number;

  /** Implicit or explicit pixel aspect carried by the datastream. */
  pixelAspect:
    | IAutoMovieProductionPngPicture.IPixelAspectSquare
    | IAutoMovieProductionPngPicture.IPixelAspectExplicit;

  /** Presence of orientation metadata that could transform presentation. */
  orientation: "upright" | "metadata-present";
}

/** Named shapes of `IAutoMovieProductionPngPicture`. */
export namespace IAutoMovieProductionPngPicture {
  /**
   * The `kind: "square"` variant of `pixelAspect` of
   * `IAutoMovieProductionPngPicture`.
   */
  export interface IPixelAspectSquare {
    /** No non-square physical aspect declaration. */
    kind: "square";
  }

  /**
   * The `kind: "explicit"` variant of `pixelAspect` of
   * `IAutoMovieProductionPngPicture`.
   */
  export interface IPixelAspectExplicit {
    /** Parsed pHYs physical aspect declaration. */
    kind: "explicit";

    /** Horizontal pixels per declared unit. */
    x: number;

    /** Vertical pixels per declared unit. */
    y: number;

    /** Zero means unspecified unit, one means meters. */
    unit: 0 | 1;
  }
}
