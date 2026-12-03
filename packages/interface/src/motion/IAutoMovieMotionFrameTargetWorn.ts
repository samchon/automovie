/**
 * A point of a worn prop (a glove's pocket, a strapped shield's boss, a
 * helmet's brow), read from the wearing bone and the prop's wear offset, so
 * the frame moves with the segment that wears it.
 */
export interface IAutoMovieMotionFrameTargetWorn {
  /** The variant. */
  type: "worn";

  /** The worn prop's subject. */
  prop: string;

  /** The prop's site (an affordance or point); its origin when absent. */
  site?: string;
}
