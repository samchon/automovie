/** Bodies whose balance is one question. */
export interface IBearingGroup {
  /** Number of the body that carries all others. */
  readonly first: number;

  /** Numbers of all of them, rising. */
  readonly bodies: Int32Array;
}
