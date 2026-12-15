import type { IAutoMovieViewPart } from "./IAutoMovieViewPart";

/**
 * Original common conic shoulder share across stations. The share controls
 * the corner diagonal between the quarter's chord and box corner. Add
 * optional authored departures to get the four section shares. The ellipse
 * reference share is √2 − 1.
 */
export interface IAutoMovieViewPartShoulder {
  /** Select one sourced common shoulder law. */
  kind: "shoulder";

  /**
   * Dimensionless common shoulder outline read at the physical station before
   * quarter departures.
   */
  shoulder: IAutoMovieViewPart.IOutline;

  /**
   * Optional per-quarter dimensionless offsets from the common shoulder, in
   * cyclic order.
   */
  departures?: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>;
}
