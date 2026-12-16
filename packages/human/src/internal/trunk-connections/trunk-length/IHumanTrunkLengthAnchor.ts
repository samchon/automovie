/** One landmark covariation corner of the trunk axial station map. */
export interface IHumanTrunkLengthAnchor {
  /** Anatomical landmark name (e.g., ANSUR II site). */
  readonly name: string;
  /**
   * Reference landmark position as a fraction of the hip-to-suprasternale run.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly share: number;
  /** Regression slope: mm of landmark height change per mm of trunk-run change. */
  readonly slope: number;
}
