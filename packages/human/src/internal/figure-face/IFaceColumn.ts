/**
 * One cut across a flat drawn mark, in the frame of its site: `x` to the left of the person and
 * `y` up, metres. The columns of a mark go from the right of the person to the left.
 */
export interface IFaceColumn {
  /** Lower end of the cut. */
  readonly low: readonly [x: number, y: number];

  /** Upper end of the cut. */
  readonly high: readonly [x: number, y: number];
}
