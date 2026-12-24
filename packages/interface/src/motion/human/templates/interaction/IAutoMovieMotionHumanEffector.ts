import type { IAutoMovieMotionHumanEffectorBack } from "./IAutoMovieMotionHumanEffectorBack";
import type { IAutoMovieMotionHumanEffectorChest } from "./IAutoMovieMotionHumanEffectorChest";
import type { IAutoMovieMotionHumanEffectorElbow } from "./IAutoMovieMotionHumanEffectorElbow";
import type { IAutoMovieMotionHumanEffectorFoot } from "./IAutoMovieMotionHumanEffectorFoot";
import type { IAutoMovieMotionHumanEffectorForearm } from "./IAutoMovieMotionHumanEffectorForearm";
import type { IAutoMovieMotionHumanEffectorHand } from "./IAutoMovieMotionHumanEffectorHand";
import type { IAutoMovieMotionHumanEffectorHead } from "./IAutoMovieMotionHumanEffectorHead";
import type { IAutoMovieMotionHumanEffectorHeld } from "./IAutoMovieMotionHumanEffectorHeld";
import type { IAutoMovieMotionHumanEffectorImplied } from "./IAutoMovieMotionHumanEffectorImplied";
import type { IAutoMovieMotionHumanEffectorKnee } from "./IAutoMovieMotionHumanEffectorKnee";
import type { IAutoMovieMotionHumanEffectorPelvis } from "./IAutoMovieMotionHumanEffectorPelvis";
import type { IAutoMovieMotionHumanEffectorShin } from "./IAutoMovieMotionHumanEffectorShin";
import type { IAutoMovieMotionHumanEffectorWorn } from "./IAutoMovieMotionHumanEffectorWorn";

/**
 * A point of a person that makes a contact: a hand surface, a foot point, the
 * head, the pelvis, a knee, an elbow, a forearm, the back, a point of a prop the
 * person holds or wears, or the working point of a tool the hand only mimes.
 *
 * Each effector has a frame: its origin at the contact point and its +Y the
 * outward normal of the surface that touches (out of the palm for a palm,
 * down out of the sole for a foot, out of the face for the forehead), so a
 * goal's `contact` alignment lays that surface on the target.
 *
 * A held prop's point (`IHeld`) is an effector of the person too: a tool's
 * tip on the work, a hat's band onto the crown, a ring's hole onto a finger.
 * Use it, not the holding hand, whenever the prop's point must land: the
 * command that places it moves the holding hand by the inverse of the hand's
 * hold on the prop, so the prop's point reaches the target while the hand
 * keeps its grip.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanEffector =
  | IAutoMovieMotionHumanEffectorHand
  | IAutoMovieMotionHumanEffectorFoot
  | IAutoMovieMotionHumanEffectorHead
  | IAutoMovieMotionHumanEffectorPelvis
  | IAutoMovieMotionHumanEffectorKnee
  | IAutoMovieMotionHumanEffectorElbow
  | IAutoMovieMotionHumanEffectorForearm
  | IAutoMovieMotionHumanEffectorShin
  | IAutoMovieMotionHumanEffectorBack
  | IAutoMovieMotionHumanEffectorChest
  | IAutoMovieMotionHumanEffectorHeld
  | IAutoMovieMotionHumanEffectorImplied
  | IAutoMovieMotionHumanEffectorWorn;

/** The variants of {@link IAutoMovieMotionHumanEffector}. */
export namespace IAutoMovieMotionHumanEffector {
  /** A line through a held prop, from one of its sites to another. */
  export interface IAxis {
    /** The site the line starts at (a tool's grip). */
    from: string;
    /** The site the line points to (a tool's head). */
    to: string;
    /**
     * The site whose outward normal the goal brings to the target's +Y (a
     * blade's edge); the turn about the line stays free when absent.
     */
    edge?: string;
  }
}
