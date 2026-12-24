/**
 * A point along a link (`segment`).
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionEntityReaderSegmentTarget {
  /** The variant. */
  type: "segment";

  /** The link id. */
  link: string;

  /** The share from the joint to the child's joint. */
  share: number;

  /** The surface side; the axis when absent. */
  face?: "front" | "back" | "left" | "right";
}
