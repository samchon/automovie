/** The length of a way up to rising parameters. */
export interface ILengthTable {
  /** Parameters, one more than there are parts. */
  readonly places: readonly number[];

  /** Length up to each of them. */
  readonly lengths: readonly number[];

  /** Piece of the track in which each part lies. */
  readonly pieces: readonly number[];
}
