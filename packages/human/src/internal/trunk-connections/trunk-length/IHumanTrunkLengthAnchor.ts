/** One landmark covariation corner of the trunk axial station map. */
export interface IHumanTrunkLengthAnchor {
  /** Anatomical landmark name (e.g., ANSUR II site). */
  readonly name: string;
  /** Reference landmark position as a fraction in (0, 1) of the hip-to-suprasternale run. */
  readonly share: number;
  /** Regression slope: mm of landmark height change per mm of trunk-run change. */
  readonly slope: number;
}
