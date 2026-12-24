/** What is known of the surface that a line can meet while it moves. */
export interface ILaidStretch {
  /** Greatest length by which the place moves for each metre that the line or the surface does. */
  readonly steep: number;

  /** Greatest way along the line from the place that it meets half way to any other one, metres. */
  readonly spread: number;

  /** Greatest turn of the normal for each metre over the surface, radians. `Infinity` where it can have an edge. */
  readonly bend: number;

  /** Whether all of them lie on one flat face. */
  readonly flat: boolean;
}
