/** How a program of a movement ended. */
export interface IMassSolution {
  /** `none` is proven, and `stalled` proves nothing. */
  readonly type: "solved" | "none" | "stalled";

  /** The unknowns, empty where it is not solved. */
  readonly values: readonly number[];
}
