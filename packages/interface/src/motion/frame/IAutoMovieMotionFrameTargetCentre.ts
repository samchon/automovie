/**
 * The centre of a round prop, such as a ball: the centre of the collider that
 * gives it its radius, with the prop's own axes.
 *
 * The centre need not be the prop's root, so name this frame when a movement
 * meets the prop by its radius.
 */
export interface IAutoMovieMotionFrameTargetCentre {
  /** The variant. */
  type: "centre";

  /** The round prop's subject. */
  entity: string;
}
