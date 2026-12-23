import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * A place identified by another performer's placed action. Bind the action
 * and its material sites on entry. Read their pose on the requesting goal's
 * clock, so a live parry follows the moving blade. The requesting performer's
 * heading on the floor supplies the axes.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetAgainst {
  /** The variant. */
  type: "against";

  /** The anchor of the other performer's action. */
  against: IAutoMovieMotionPerformance.IActionKey;

  /**
   * `struck` selects the region of the requesting performer targeted by the
   * strike. `wielded` selects the held tool's working line from its declared
   * `from` site to its `tip` site. A parry can wield a tool without striking.
   * Refuse a missing or ambiguous region or working line.
   */
  part: "struck" | "wielded";

  /**
   * How far a `wielded` point lies from the grip toward the tip, from 0 to 1.
   * Defaults to 0.5.
   *
   * @minimum 0
   * @maximum 1
   */
  share?: number;
}
