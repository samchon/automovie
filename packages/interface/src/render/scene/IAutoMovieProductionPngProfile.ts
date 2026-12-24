import type { AutoMovieProductionPngRole } from "./AutoMovieProductionPngRole";

/**
 * The exact PNG picture facts the deterministic writers emit for one picture.
 *
 * `resolveProductionPngProfile` builds it, and `assertProductionPngPicture`
 * refuses a parsed PNG that differs in any compared field. The maker of the
 * picture states its size, bits, channels and colour meaning; the fields with a
 * single literal are the same in every PNG the writers emit.
 */
export interface IAutoMovieProductionPngProfile {
  /** Profile schema version. */
  version: 1;

  /** What the PNG is written for, named in a mismatch error. */
  role: AutoMovieProductionPngRole;

  /** Stored image width in pixels. */
  width: number;

  /** Stored image height in pixels. */
  height: number;

  /** Bits per channel: 16 for measured values such as depth or position. */
  bitDepth: 8 | 16;

  /** Channel layout. */
  color: "gray" | "gray-alpha" | "rgb" | "rgba";

  /**
   * Alpha convention: `none` for a layout without alpha, and `straight` for
   * color channels that are not premultiplied by it.
   */
  alpha: "none" | "straight";

  /** Interlace method; the writers never interlace. */
  interlace: "none";

  /**
   * What the color channels mean: display-referred sRGB, linear light, or
   * `data` for measured values a reader must not manage as color.
   */
  colorSpace: "srgb" | "linear" | "data";

  /**
   * Pixel aspect; the writers emit square pixels, and a PNG without a physical
   * pixel ratio is read as square.
   */
  pixelAspect: "square";

  /** Stored orientation; the writers never rotate. */
  orientation: "upright";
}
