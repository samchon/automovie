/** Between which numbers a ground stays over a rectangle of the plan. */
export interface IGroundRange {
  /** Its height, metres. */
  readonly height: readonly [least: number, most: number];

  /** Its climb for each metre along `+X`. */
  readonly x: readonly [least: number, most: number];

  /** Its climb for each metre along `+Z`. */
  readonly z: readonly [least: number, most: number];

  /** Greatest change of its climb for each metre, 0 for one plane and `Infinity` where it has an edge. */
  readonly bend: number;
}
