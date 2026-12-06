/** Film seconds from lift to plant for one shuffle step. */
export interface IHumanShuffleSpan {
  /** The second it leaves. */
  start: number;

  /** The second it stands again. */
  end: number;
}
