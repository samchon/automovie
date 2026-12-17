import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** One movement of the body under a worn garment. */
export interface IAutoMovieGarmentStep {
  /**
   * Seconds that the movement takes.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;

  /** World `XYZ` metres of the body's skin at the end, in the wearer's vertex order. */
  readonly positions: ArrayLike<number>;

  /**
   * Where the origin of the pieces' placements stands on the body at the end.
   * Held openings follow its height.
   */
  readonly at: IAutoMovieVector3;

  /**
   * Coulomb coefficient between the cloth and what it touches, or 0 for cloth
   * that slides freely.
   *
   * @minimum 0
   */
  readonly friction: number;
}
