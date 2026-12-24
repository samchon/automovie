/** Two links between which a skin folds. */
export interface ISkinFold {
  /** Number of the link that it is seen from. */
  readonly from: number;

  /** Number of the link that carries the skin. */
  readonly to: number;

  /** Distance of the farthest point of that skin from the origin of its link, metres. */
  readonly radius: number;
}
