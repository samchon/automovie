/**
 * What a coordinate does without any drive, given as measured rows: a rubber stop, a clip,
 * a switch, a magnet or a fan.
 *
 * Pushes are newton metres for a turn and newtons for a slide, toward greater values.
 */
export interface IAutoMovieRigPassive {
  /**
   * Push over the value, linear between rows, and beyond the outer rows as steep as between
   * the outer two. Where it changes from plus to minus is a place of rest. A switch has
   * two of them, and a clip that presses while it is shut has its own beyond the range.
   * Absent, none.
   *
   * @minItems 2
   */
  readonly byValue?: readonly IAutoMovieRigPassive.IRow[];

  /**
   * Push over the change per second, read as `byValue` is. Absent, none.
   *
   * @minItems 2
   */
  readonly bySpeed?: readonly IAutoMovieRigPassive.IRow[];
}
export namespace IAutoMovieRigPassive {
  /** The push at one value or speed. */
  export interface IRow {
    /** The value or the speed, strictly rising from row to row. */
    readonly at: number;

    /** The push there. */
    readonly push: number;
  }
}
