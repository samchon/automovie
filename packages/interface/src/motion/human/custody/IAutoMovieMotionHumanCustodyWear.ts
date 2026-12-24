import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetLink } from "../../frame/IAutoMovieMotionFrameTargetLink";
import type { IAutoMovieMotionFrameTargetSegment } from "../../frame/IAutoMovieMotionFrameTargetSegment";
import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * Worn on a body (own or a partner's): a bone, or a body region whose bone
 * the owner resolves.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyWear {
  /** The variant's tag: `wear`. */
  type: "wear";
  /**
   * The site (a region), link (a bone) or point along a link (a ring a third
   * of the way along a finger's proximal phalanx) it is worn on; a segment is
   * worn on its link's bone.
   */
  on:
    | IAutoMovieMotionFrameTargetSite
    | IAutoMovieMotionFrameTargetLink
    | IAutoMovieMotionFrameTargetSegment;
  /**
   * Metres and rotation in the wear frame. With `IPlace.via`, the named
   * socket takes this pose. Otherwise the prop's origin takes it. Omit both
   * `offset` and `seat` to lay it against the wear site's outward normal.
   */
  offset?: IAutoMovieRigidTransform;
  /**
   * The place the prop's `via` socket, or its origin, is laid on, read as the
   * prop lands, such as a hat's former seat. The prop then keeps that place on the
   * bone of `on`. A seat and an offset are mutually exclusive.
   */
  seat?: IAutoMovieMotionFrameTarget;
}
