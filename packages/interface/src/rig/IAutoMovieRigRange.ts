/** A closed interval of values, in the unit of the coordinate. */
export interface IAutoMovieRigRange {
  /** Least value. */
  readonly least: number;

  /** Greatest value, at least `least`. */
  readonly most: number;
}
