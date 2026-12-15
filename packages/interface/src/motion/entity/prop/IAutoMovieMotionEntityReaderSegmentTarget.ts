/** A point along a link (`segment`). */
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
