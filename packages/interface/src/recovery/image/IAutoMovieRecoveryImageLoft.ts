import type { IAutoMovieEllipticLoft } from "../../model/IAutoMovieEllipticLoft";
import type { IAutoMovieRecoveryDimensionScales } from "../reconstruction/IAutoMovieRecoveryDimensionScales";

/**
 * Open lateral surface recipe with aligned elliptical X/Z sections. Compilation
 * applies width and depth scales about the supplied frame origin and height
 * about the first saved Y station, then produces a bicubic atlas. Pictures show
 * neither the caps nor the interior, so the surface has none.
 */
export interface IAutoMovieRecoveryImageLoft {
  /** Select the aligned elliptical X/Z section representation. */
  family: "aligned-elliptical-sections";

  /** Recovered object identifier used in the generated model. */
  objectId: string;

  /** Supplied metric frame in which the coefficients were fitted. */
  frame: string;

  /** Unedited section radii, centers, and longitudinal span intervals in metres. */
  loft: IAutoMovieEllipticLoft;

  /**
   * Independent width, depth, and height factors, each positive. Width and
   * depth scale about the X/Z origin, and height about the first saved Y
   * endpoint.
   */
  dimensions: IAutoMovieRecoveryDimensionScales;
}
