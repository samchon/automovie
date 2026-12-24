/** A box along the axes: its least and its greatest corner, metres. */
export interface ISpan {
  /** Least x, y and z. */
  readonly least: readonly number[];

  /** Greatest x, y and z. */
  readonly most: readonly number[];
}
