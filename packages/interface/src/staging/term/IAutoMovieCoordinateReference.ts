/** One coordinate of a rig: a turn, a slide, a share over several joints or a channel. */
export interface IAutoMovieCoordinateReference {
  /** Body of the staging. */
  readonly body: string;

  /** Joint, share or channel of its rig, whose ids share one namespace. */
  readonly of: string;

  /**
   * Axis of a joint with several, or `x`, `y` or `twist` of a ball. Absent, the
   * joint, share or channel has a single coordinate. Without the choice among several
   * the reference names nothing.
   */
  readonly axis?: string;
}
