/** Class-specific state for queries on the shared surface hierarchy. */
export interface IHumanFaceUnitsGrid {
  /** Lowest coordinate corner of the admitted samples, metres. */
  lo: number[];

  /** Bit m admits the complete polygon mask m in this class. */
  accept: number;

  /** Static-neighbourhood border checks keyed by the 4.5 mm cell. */
  moverCells: Map<number, boolean>;
}
