/**
 * Marks whose support reaches each triangle, in compressed sparse rows.
 */
export interface IHumanSkinMarkSupport {
  /**
   * Start of each triangle's row in `marks`, one more entry than triangles;
   * row `t` spans `offsets[t]` to `offsets[t + 1]`.
   */
  readonly offsets: Int32Array;

  /** Mark numbers, ascending within each row. */
  readonly marks: Int32Array;
}
