import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * Another target's frame seen in a mirror: reflected in the plane through
 * the mirror target's origin, square to its +Y (a mirror site's outward
 * normal), both read at the same second, so a face's reflection a gaze is
 * aimed at moves with the face and with the glass.
 *
 * The origin is reflected. The axes are reflected too and then the X axis
 * is negated again, so the frame stays a proper rotation: a reflection
 * alone would turn a right-handed frame left-handed. Its +Y and +Z are the
 * reflections of the original's.
 */
export interface IAutoMovieMotionFrameTargetMirror<
  Of = IAutoMovieMotionFrameTarget,
> {
  /** The variant. */
  type: "mirror";

  /** The target whose reflection is read. */
  of: Of;

  /** The mirror: its origin on the plane, its +Y the plane's normal. */
  plane: Of;
}
