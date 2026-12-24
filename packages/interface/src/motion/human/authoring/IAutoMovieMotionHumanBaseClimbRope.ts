import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * A rigid vertical rope or pole climbed with one or two hands and a foot lock.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseClimbRope {
  /** The variant's tag. */
  type: "rope";

  /**
   * A fixed prop's vertical bar affordance, with its length along site +X.
   * A prop that moves by `Base.ropeTranslation` also admits an existing lock
   * on that same bar. The requested rise is relative to the moving bar.
   */
  line: IAutoMovieMotionFrameTargetSite;

  /** Nonzero metres of vertical travel. Negative travel starts in a rope lock. */
  rise: number;

  /** The feet lock around the line. A course without the lock is unsupported. */
  feet?: boolean;
}
