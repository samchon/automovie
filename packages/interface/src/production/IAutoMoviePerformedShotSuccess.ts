import type { IAutoMovieShot } from "../cinematics/IAutoMovieShot";
import type { IAutoMovieMotion } from "../motion/IAutoMovieMotion";
import type { IAutoMoviePerformedShot } from "./IAutoMoviePerformedShot";

/**
 * The performance compiled, every clip passed `validateMotion`, and the
 * assembled shot passed the shot artifact contract.
 */
export interface IAutoMoviePerformedShotSuccess {
  /** Discriminator. */
  success: true;

  /** The assembled shot, ready for the cut. */
  shot: IAutoMovieShot;

  /**
   * The synthesized clip per performing scene node, keyed by node id. A
   * planted actor's entry is its stance-planted clip.
   */
  motions: Record<string, IAutoMovieMotion>;

  /**
   * World-space foot-plant runs, one entry per actor whose motion carries a
   * gait cycle or resumed opening plants and whose rig has recognized feet,
   * ordered by node id.
   */
  plants: Array<IAutoMoviePerformedShot.ISuccessPlant>;
}
