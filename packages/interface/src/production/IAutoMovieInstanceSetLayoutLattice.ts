import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** The `kind: "lattice"` variant of `IAutoMovieInstanceSetLayout`. */
export interface IAutoMovieInstanceSetLayoutLattice {
  /** Three-dimensional rectangular lattice. */
  kind: "lattice";

  /** Positive integer rows along local Z. */
  rows: number;

  /** Positive integer columns along local X. */
  columns: number;

  /** Positive integer layers along local Y. */
  layers: number;

  /** Positive center-to-center spacing in meters. */
  spacing: IAutoMovieVector3;
}
