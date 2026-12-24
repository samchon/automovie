/** What a track reads at one instant. */
export interface IKeySegment {
  /** Index of the key it leaves, or of the only key it reads. */
  readonly from: number;
  /** Index of the key it goes to, equal to `from` when one key alone holds. */
  readonly to: number;
  /** Share of the way from one to the other, inside `(0, 1)` between two keys. */
  readonly share: number;
}
