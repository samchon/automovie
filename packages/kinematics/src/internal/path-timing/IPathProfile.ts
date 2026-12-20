/** Achieved seconds from the start and speed at every path knot. */
export interface IPathProfile {
  readonly duration: number;
  readonly times: readonly number[];
  readonly speeds: readonly number[];
  /** Constant path acceleration on each interval. */
  readonly accelerations: readonly number[];
  /** Slower member of the final bracket and its faster neighbor, equal on a match. */
  readonly bracket: readonly [number, number];
}
