import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

/**
 * The skeleton rest configuration extracted from the native field path:
 * the admitted joint chain after segment lengths and hip support, and every
 * segment's rest frame in the figure frame.
 *
 * Millimetres throughout, right-handed +X forward, +Y up, +Z anatomical
 * right; divide origins by 1000 for render-side metres. The frames are the
 * exact joint centres and orientations `AutoMovieHumanF1.nativeFrom`
 * composes for the same fields, before any skin source law is generated.
 */
export interface IHumanNativeSkeletonRest {
  /**
   * The person's joint chain, parent first: each segment's origin in its
   * parent's frame and its reference rotation, after every segment length
   * moved its far joint and the hip support placed the femur's half-span.
   * Admitted against the stored name/parent topology.
   */
  chain: readonly IAutoMovieHumanSegmentJoint[];

  /**
   * Every segment's rest frame in the figure frame by segment name:
   * forward kinematics `A_child = A_parent R`, `o_child = o_parent +
   * A_parent offset` over the admitted chain at the reference rotations.
   * When a wall reference is supplied the final eye and ear origins include
   * their soft-tissue displacements. The chain itself retains the bone offsets.
   */
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
}
