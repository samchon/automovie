/** Metric geometry for the cylindrical handle and flat working head. */
export interface IGroomingPropDrawHead {
  /** Entire tool length along Z, in metres. */
  length: number;

  /** Cylindrical handle diameter and grip aperture, in metres. */
  width: number;

  /** Extent of the working head along Z, in metres. */
  head: number;

  /** Working-head span across X, in metres. */
  across: number;
}
