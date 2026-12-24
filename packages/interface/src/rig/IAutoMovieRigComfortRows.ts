/**
 * A measured cost that is no square, by its slope.
 *
 * The slope and not the cost is stated, because two joints share a movement by
 * their slopes. Straight pieces of a cost would let one move first and then the
 * other.
 */
export interface IAutoMovieRigComfortRows {
  /** The variant. */
  readonly type: "rows";

  /**
   * How fast the cost grows at values of the coordinate, in rising order. It is
   * linear between rows and goes on straight beyond them. It never falls, and it
   * is 0 where the body likes the coordinate best.
   *
   * @minItems 2
   */
  readonly rows: readonly IAutoMovieRigComfortRows.IRow[];
}
export namespace IAutoMovieRigComfortRows {
  /** The slope at one value. */
  export interface IRow {
    /** Value of the coordinate, in its unit. */
    readonly at: number;

    /**
     * Growth of the cost there, for each radian or metre. Negative below the best
     * value.
     */
    readonly slope: number;
  }
}
