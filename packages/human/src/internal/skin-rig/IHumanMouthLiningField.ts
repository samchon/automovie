import type { AutoMovieGeometryHarmonicFieldOperations } from "@automovie/geometry";

/** The mouth's harmonic extension and its distribution to physical copies. */
export interface IHumanMouthLiningField {
  /** The operator between the bounds and the free lining. */
  field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField;
  /** Free lining vertices and their corresponding rows in the solve. */
  vertices: readonly number[];
  rows: readonly number[];
}
