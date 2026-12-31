/**
 * A vertex stream as each of two surfaces holds it.
 *
 * Both have one row for each vertex of the source, whichever of them the surfaces use.
 */
export interface IAttributeLayer {
  readonly source: ArrayLike<number>;

  /** The same stream as `source` where the reduced surface keeps its rows. */
  readonly reduced: ArrayLike<number>;

  /** Members of a row. */
  readonly size: number;

  /** Greatest change of each member, or of the whole row. */
  readonly limit: number;

  /** Whether the length of the change of a row is held to the limit, not each member. */
  readonly together: boolean;
}
