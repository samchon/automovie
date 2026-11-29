import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { AutoMovieGripKind } from "../model/AutoMovieGripKind";
import type { IAutoMovieHumanDigitGoal } from "./IAutoMovieHumanDigitGoal";
import type { IAutoMovieHumanLimbGoal } from "./IAutoMovieHumanLimbGoal";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanGraspUse } from "./IAutoMovieMotionHumanGraspUse";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionProfile } from "./IAutoMovieMotionProfile";

/**
 * A hand gripping a site and closing on it (`AutoMovieMotionHumanGrip`): which
 * digits close for a grip kind, each digit's phalanges as the body's own
 * colliders, and the finger angles at contact, solved, never authored.
 *
 * Closure is the engine's `curlChainUntilContact` (the auto-grasp stopping
 * rule of Miller and Allen 2004): the digits named by the grip kind close proximal to distal
 * until each phalanx first touches the object, the four fingers before the
 * thumb so the thumb closes over them as in a power grip (Napier 1956; the
 * Cutkosky and Feix oppositions the grip kinds name):
 *
 * - `power`, `lateral` and `two-hand`: the four fingers, then the thumb;
 * - `hook`: the four fingers, the thumb left relaxed;
 * - `precision`: the thumb, the index and the middle finger, the ring and little
 *   fingers left relaxed.
 *
 * The curl runs on the hand alone, from its rest or from the open shape a law
 * passes (an offered hand opens its thumb before it closes), with the object
 * carried into the rest hand's frame by the planned grasp (the hand's world
 * wrist and rotation), so the angles depend only on where the object sits in
 * the hand, which a grip keeps fixed, and are computed once per grasp. Each
 * phalanx is the capsule the body's physical profile declares on that digit
 * bone, its radius and its far end read from the collider, so contact meets
 * what is drawn; a body whose profile declares no digit colliders is refused,
 * since its finger thickness is unknown.
 */
export namespace IAutoMovieMotionHumanGrip {
  /**
   * A hand that reaches a site, closes on it, moves through stages and opens.
   *
   * @template Instant The instants the phases name.
   */
  export interface IOn<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The site gripped, on a prop or on a performer (a partner's hand). */
    target: IAutoMovieMotionFrameTarget.ISite;
    /** The hand. */
    side: AutoMovieHumanSide;
    /** The grip kind; the affordance's own when absent. */
    grip?: AutoMovieGripKind;
    /** Where along a grip band the hand takes it, a share 0..1; the band's middle when absent. */
    along?: number;
    /** The later use the grasp must also hold in; none when absent. */
    use?: IAutoMovieMotionHumanGraspUse.IUse;
    /** The instant the arm leaves the entry posture; the action's start when absent. */
    from?: Instant;
    /** The instant the digits close on the site. */
    at: Instant;
    /** Stages after the closure, moving the held site; none when absent. */
    stages?: readonly IAutoMovieMotionHumanReach.Stage<Instant>[];
    /** The instant the hand opens; the hold continues past the action when absent. */
    release?: Instant;
    /** Whether the closure takes custody of a prop; `true` for a prop site. */
    take?: boolean;
    /** The elbow's bend; the entry's side when absent. */
    elbow?: IAutoMovieMotionHumanReach.Elbow;
  }

  /** A grip resolved at a second. */
  export interface IAt {
    /** The site. */
    target: IAutoMovieMotionFrameTarget.ISite;
    /** The hand. */
    side: AutoMovieHumanSide;
    /** The grip kind; the affordance's own when absent. */
    grip?: AutoMovieGripKind;
    /** The share along a grip band; the middle when absent. */
    along?: number;
    /** The second, since the action's start. */
    seconds: number;
  }

  /** The bar line a closed hand lays across its palm. */
  export interface ILine {
    /** A point on the line, in the hand's rest frame. */
    point: IAutoMovieVector3;
    /** The line's unit direction, in the hand's rest frame. */
    axis: IAutoMovieVector3;
  }

  /** A grip resolved at a second. */
  export interface IHeld {
    /** The arm's goal: the grip socket, the hand's rotation, the contact and its freedom. */
    goal: IAutoMovieHumanLimbGoal;
    /** The digits' closure on the part, solved against its solid. */
    digits: readonly IAutoMovieHumanDigitGoal[];
    /** How wide the hand opens on the way, metres. */
    aperture: number;
    /** The closed hand's bar line, for a bar or handle; none for other grips. */
    line?: ILine;
    /** The discrete alternatives where one grip cannot hold; none when the grip is the only one. */
    candidates?: IAutoMovieHumanLimbGoal.IFamily;
  }

  /** The freedom a hand gripping a site has. */
  export interface IFreedom {
    /** The site. */
    target: IAutoMovieMotionFrameTarget.ISite;
    /** The hand. */
    side: AutoMovieHumanSide;
    /** The grip kind; the affordance's own when absent. */
    grip?: AutoMovieGripKind;
  }

  /** The width across a grasp, for an aimed approach's target width. */
  export interface IWidth {
    /** The gripped thing: a site, or any target whose kind names a width default. */
    target: IAutoMovieMotionFrameTarget;
    /** The hand. */
    side: AutoMovieHumanSide;
    /** The grip kind; the affordance's own when absent. */
    grip?: AutoMovieGripKind;
  }

  /** How a gripping hand moves a mechanism. */
  export type Mechanism = IPress | ITurn | ISlide | ISwing;

  /** Pressed along the target's +Y. */
  export interface IPress {
    type: "press";
    /** The travel, metres; the joint's own travel when absent. */
    travel?: number;
  }

  /** Turned about the target's +Y. */
  export interface ITurn {
    type: "turn";
    /** The turn, degrees. */
    angle: number;
  }

  /** Slid along the target's +X. */
  export interface ISlide {
    type: "slide";
    /** The travel, metres. */
    travel: number;
  }

  /** Swung about a hinge line. */
  export interface ISwing {
    type: "swing";
    /** The swing, degrees. */
    angle: number;
    /** The hinge's frame (its +Y is the hinge line); the site's own joint axis when absent. */
    hinge?: IAutoMovieMotionFrameTarget;
  }

  /**
   * A gripping hand that drives a mechanism, and the joint behind it when the
   * target resolves to one.
   *
   * @template Instant The instants the phases name.
   */
  export interface IDrive<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** What is operated: a prop site with a joint, or any target. */
    target: IAutoMovieMotionFrameTarget;
    /** The hand surface that operates it (a digit tip for a button). */
    effector: IAutoMovieMotionHumanEffector.IHand;
    /** How it moves. */
    mechanism: Mechanism;
    /** The joint's travel profile; minimum-jerk when absent. */
    profile?: IAutoMovieMotionProfile;
    /** The instant the arm leaves the entry posture; the action's start when absent. */
    from?: Instant;
    /** The instant the hand takes the target. */
    at: Instant;
    /** The instant the mechanism has moved; held to the action's end when absent. */
    until?: Instant;
    /** The instant the arm is back; it stays when absent. */
    to?: Instant;
    /** The recruitment ladder; the defaults key `reach.recourse` when absent. */
    recourse?: readonly IAutoMovieMotionHumanReach.Recourse[];
  }

  /** A mechanism whose drive time is asked. */
  export interface IDuration {
    /** The mechanism. */
    mechanism: Mechanism;
  }

  /** A hand's rotation, for laws that compose it with a frame. */
  export interface IRotation {
    /** The rotation from rest, world. */
    rotation: IAutoMovieQuaternion;
    /** The freedom the grip leaves. */
    freedom: IAutoMovieMotionContactFreedom;
  }

  /** A digit. */
  export type Digit = "Index" | "Middle" | "Ring" | "Little" | "Thumb";

  /**
   * Close a hand's digits on an object. Result returned by HumanGrip.close. The
   * closed finger angles of that hand and each closing digit's final gap,
   * metres.
   */
  export type ICloseResult = {
    /** Closed finger-joint rotations in clinical degrees. */
    joints: IAutoMovieMotionHumanPosture["joints"];
    /**
     * Final signed digit-to-collider gaps in metres, positive while separated;
     * only digits participating in this grip are present.
     */
    gaps: Partial<Record<IAutoMovieMotionHumanGrip.Digit, number>>;
  };
}
