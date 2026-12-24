import type { IHumanHarmonicField } from "./IHumanHarmonicField";

/** The mouth's harmonic extension and its distribution to physical copies. */
export interface IHumanMouthLiningField {
  /** The operator between the bounds and the free lining. */
  field: IHumanHarmonicField;
  /** Free lining vertices and their corresponding rows in the solve. */
  vertices: readonly number[];
  rows: readonly number[];
}
