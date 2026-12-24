/**
 * How a link stands and moves at both ends of a section, as maps of the points of its
 * frame. Each has three rows of four numbers: a row of the matrix, then the shift.
 */
export interface ILinkMaps {
  /** Length of the section, seconds. */
  readonly seconds: number;

  /**
   * The control points of the cubic through both ends with the rates there: four maps, or
   * both ends alone when the section has no length.
   */
  readonly places: readonly Float64Array[];

  /**
   * The control values of its rate: three maps, or both ends alone when the section has no
   * length.
   */
  readonly rates: readonly Float64Array[];

  /**
   * Greatest length that the matrix of each map in `rates` gives a unit vector, or more.
   * At both ends it is the turning speed, radians per second.
   */
  readonly spins: readonly number[];

  /**
   * The rate of that rate at both ends: two maps between which it runs straight, or none
   * when the section has no length.
   */
  readonly changes: readonly Float64Array[];
}
