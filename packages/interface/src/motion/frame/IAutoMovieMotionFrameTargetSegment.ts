/**
 * A point along a link of an entity's rig: on its axis, or on its collider's
 * surface on one face. A hand laid on a thigh half a hand above the knee, or
 * on the front of the other upper arm, names its place this way.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetSegment<
  Face = IAutoMovieMotionFrameTargetSegment.Face | "down",
> {
  /** The variant. */
  type: "segment";

  /** The entity's subject; the acting performer when absent. */
  entity?: string;

  /** The link id: an `AutoMovieHumanoidBone` for a performer. */
  link: string;

  /**
   * The share along the link, 0 at its joint and 1 at its child's joint (its
   * tip for a terminal link).
   */
  share: number;

  /**
   * The face the point lies on, in the link's frame: `front` along its +Z,
   * `back` along -Z, `left` along +X, `right` along -X. With a face the
   * origin is on the link's collider surface there, +Y the outward surface
   * normal; on the link's axis, +Y the link's own, when absent.
   *
   * `down` is whichever of the four faces most nearly downward as the operation
   * is entered, and stays that face while the link turns: the side of a
   * presented forearm that another hand takes from below.
   */
  face?: Face;
}

/** Companion types of {@link IAutoMovieMotionFrameTargetSegment}. */
export namespace IAutoMovieMotionFrameTargetSegment {
  /** A face named in the link's own frame. */
  export type Face = "front" | "back" | "left" | "right";
}
