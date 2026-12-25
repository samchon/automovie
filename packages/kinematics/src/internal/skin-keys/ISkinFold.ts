/** Two links between which a skin folds. */
export interface ISkinFold {
  /** Number of the link on one side. */
  readonly from: number;

  /** Number of the link on the other side. */
  readonly to: number;
}
