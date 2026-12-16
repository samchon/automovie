import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanTarget } from "../human/templates/interaction/IAutoMovieMotionHumanTarget";

/** A default place in the acting performer's proportions. */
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
   * - `hang`: the grip socket of an arm hanging straight from its shoulder
   *   (a loaded arm), abducted just enough that the closed hand (half the
   *   hand's breadth deep) clears the thigh's outer surface, by at most the
   *   defaults key `clearance.armSwing`. Give it as an arm's goal to keep a
   *   hanging arm clear of the thighs; its axes are `carry`'s. For a leg, the
   *   sole socket of a foot
   *   hanging below its hip with the knee flexed by `hang.knee` (a lost
   *   stirrup).
   * - `clasp`: hands folded flat before the body, the right over the left,
   *   forearms level ahead of upper arms hanging at the sides, halfway down
   *   from the sternum to the waist. For the right hand, the left hand's
   *   dorsum, +Y up and +Z ahead, which its palm is laid on; for the left
   *   hand, its own palm's place one wrist thickness lower, +Y down.
   * - `behindHead`: where that side's palm lies on the back of the head,
   *   beside the midline: a ray onto the head's colliders toward the
   *   head's centre from behind it, turned toward the side just far enough
   *   that a flat hand laid there, fingers toward the midline and up, reaches
   *   the midline and no farther, so two hands' fingertips meet there; +Y the
   *   head's outward normal there, +Z the direction those fingers lie, square
   *   to it.
   * - `chinOnFists`: fists stacked one hand breadth apart under the chin,
   *   the right over the left. For the right hand, the `chin` region, +Y its
   *   outward normal, which the upper fist meets; for the left hand, the
   *   point one hand breadth below it, +Y down, which the lower fist's top
   *   meets under the right fist. +Z ahead.
   * - `aboveKnee`: where that side's palm braces on its own thigh, half the
   *   body's hand length above the knee on the thigh's front: the skin of
   *   the thigh's colliders there, +Y their outward normal (or world up,
   *   with `normal` `up`), +Z the thigh's direction toward the knee made
   *   square to +Y, which the fingers lie along (Kingma, Faber and van
   *   Dieën 2016, J Biomech 49:881: a hand on the thigh "just above the
   *   knee" supports the trunk in a low posture). It is the skin frame
   *   only; the palm's own standoff is the reaching command's.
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
    | "hang"
    | "clasp"
    | "behindHead"
    | "chinOnFists"
    | "aboveKnee"
    | "presented"
    | "lap"
    | "shoulder"
    | "hipSeat"
    | "boxCarry";

  /**
   * The side a place by one limb is taken on; the place's own, or the
   * midline, when absent. `carry`, `hang`, `clasp`, `behindHead`,
   * `chinOnFists`, `aboveKnee`, `presented`, `shoulder` and `hipSeat` need one.
   */
  side?: AutoMovieHumanSide;

  /**
   * The performer whose body the place is on, for `lap`; the acting
   * performer when absent.
   */
  entity?: string;

  /**
   * The limb a sided place is taken for: `arm` places a hand, `leg` a foot,
   * which only `hang` takes. `arm` when absent.
   */
  limb?: "arm" | "leg";

  /**
   * The direction a body place's +Y takes: `surface`, the skin's outward
   * normal, or `up`, world up at the same origin (a palm pressing straight
   * down on a bent-over thigh). Only `aboveKnee` reads it; `surface` when
   * absent.
   */
  normal?: "surface" | "up";
}
