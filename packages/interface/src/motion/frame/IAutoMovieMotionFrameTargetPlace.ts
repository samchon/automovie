import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanTarget } from "../human/templates/interaction/IAutoMovieMotionHumanTarget";

/**
 * A default place in the acting performer's proportions.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetPlace {
  /** The variant. */
  type: "place";

  /**
   * The place: a default place before the body (`ahead`, `desk`,
   * `floor`), placed in the performer's floor frame as it entered the
   * action, or a place on the performer's own body, read on its posture so
   * far at the second, so it rides the body (a clasp held through a walk).
   *
   * - `carry`: the grip socket of a hand whose upper arm hangs at the side,
   *   abducted just enough that the forearm clears the trunk by the skin the
   *   tangle audit allows, with the elbow flexed by the defaults key
   *   `carry.elbow`, the forearm ahead. A held prop is carried there by naming
   *   its handle site as the effector. +Y is the socket's normal and +X its
   *   forward, which a hand's forward is laid on.
   * - `presented`: the back of that side's forearm held across the front
   *   of the waist, palm down, at its middle, +Y outward: where a self
   *   touch of one's own forearm lands. The entry fit rides the root.
   * - `lap`: the top of the seated `entity`'s thighs between their middles,
   *   +Z along the floor from the mean hip to the mean knee, +Y world up.
   *   Reads the displayed thighs at the requested second.
   * - `shoulder`: that side's shoulder joint, +Y the trunk's up and +Z the
   *   trunk's forward: hand keys placed relative to the shoulder.
   * - `hipSeat`: the upper outer support point of the pelvis collider on
   *   that side, where a child or basket sits. The frame follows the displayed
   *   pelvis at that point, with +Y up and +Z forward in the displayed chest.
   * - `boxCarry`: midway between the two `carry` grip sockets on the posture
   *   so far, with +Y up and +Z forward in the displayed chest. The sockets
   *   use the default carry arm angles. This place takes no side.
   */
  name:
    | IAutoMovieMotionHumanTarget.Name
    | "carry"
    | "presented"
    | "lap"
    | "shoulder"
    | "hipSeat"
    | "boxCarry";

  /**
   * The side a place by one limb is taken on; the place's own, or the
   * midline, when absent. `carry`,
   * `presented`, `shoulder` and `hipSeat` need one.
   */
  side?: AutoMovieHumanSide;

  /**
   * The performer whose body the place is on, for `lap`; the acting
   * performer when absent.
   */
  entity?: string;
}
