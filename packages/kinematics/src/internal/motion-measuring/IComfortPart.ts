/**
 * A range of one coordinate in which its comfort is one square: `value + slope x + bend x^2`,
 * where `x` is the coordinate less `origin`, in the unit of the coordinate.
 *
 * `bend` is at the same time the weight of its squared acceleration in that unit.
 */
export interface IComfortPart {
  /** Least value at which it holds, or negative infinity. */
  readonly least: number;

  /** Greatest value at which it holds, or infinity. */
  readonly most: number;
  readonly origin: number;
  readonly value: number;
  readonly slope: number;
  readonly bend: number;
}
