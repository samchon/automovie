/**
 * What the numbers of a typed array are known to be, which makes its file smaller.
 *
 * It changes no value: an array that is not of the stated form is stored without it.
 */
export interface IArrayForm {
  /**
   * How many neighbouring numbers belong together, such as 3 for points. Each of
   * them is then compared with the same one of the neighbour before.
   *
   * @default 1
   */
  readonly stride?: number;

  /** Steps per unit, where every value is a whole number of equal steps. */
  readonly steps?: number;

  /** Whether each three numbers are a direction that `roundDirections` gives. */
  readonly directions?: boolean;
}
