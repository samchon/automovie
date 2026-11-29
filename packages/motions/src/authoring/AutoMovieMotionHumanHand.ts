import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * The hand's shapes and its digits: a named shape held over a window, the
 * digits closed on a solid (solved, never authored), an opposed pinch, a
 * digit pressing a key, the digits assigned to a sequence, and the hand's
 * rotation from a named facing.
 *
 * Closure curls the grip kind's digits proximal to distal until each phalanx
 * first touches the object (Miller and Allen 2004), the four fingers before
 * the thumb in a power grip (Napier 1956); the phalanges are the body's own
 * digit colliders.
 */
export namespace AutoMovieMotionHumanHand {
  /**
   * A named hand shape held over a window, blended in and out on the phases,
   * with an extra curl on every finger joint.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the shape, the curl and the window.
   * @returns The part, claiming the hand's digit channels.
   */
  export function shape<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IShaping<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.shape", "L32", [context, props]);
  }

  /**
   * The digits closed on an object at a grasp, pure: each closing digit curls
   * until it touches; on a bar each knuckle abducts so the finger closes
   * square to the bar's line; on a slab thinner than a phalanx every phalanx
   * stays behind its far face; a digit never ends inside the object.
   *
   * @param body The body.
   * @param props The hand, the grip kind, the hand's goal, the object's
   *   colliders and the start.
   * @returns The closed digit angles and each closing digit's gap, metres.
   */
  export function closed(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IClosed,
  ): IAutoMovieMotionHumanGrip.ICloseResult {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.closed", "L32", [body, props]);
  }

  /**
   * An opposed pad-to-pad pinch on a box (Napier 1956; Cutkosky 1989): the
   * thumb and index pads face each other along their opposition axis, opened
   * to the box's width. On a support, the box is taken above the face it
   * rests on, lifted within the pinch by the least that clears every hand
   * collider from the support's plane.
   *
   * Refuses with `affordance` (axis `box`) where the pads cannot open to the
   * width.
   *
   * @param body The body.
   * @param props The hand, the box and the plane it rests on.
   * @returns The box's frame in the wrist and the digit angles.
   */
  export function pinch(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPinch,
  ): IAutoMovieMotionHumanHand.IPinched {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.pinch", "L32", [body, props]);
  }

  /**
   * The digits closed on a site at an instant and held: `closed` against the
   * site's colliders, of a prop or a performer.
   *
   * Refuses with `affordance` (axis `target`) for a site with no colliders.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the site, the grip kind and the window.
   * @returns The part.
   */
  export function close<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IClose<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.close", "L32", [context, props]);
  }

  /**
   * The hand's rotation from rest that points its fingers and turns its palm
   * as named, in the performer's floor frame (+X left, +Y up, +Z ahead), the
   * palm orthogonalized against the fingers.
   *
   * Refuses with `parameter` (axis `facing`) where the two name parallel
   * directions.
   *
   * @param props The hand and the facing.
   * @returns The rotation from rest, floor frame.
   */
  export function facing(
    props: IAutoMovieMotionHumanHand.IFacingProps,
  ): IAutoMovieQuaternion {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.facing", "L32", [props]);
  }

  /**
   * A digit tip pressed down by a travel along the target's −Y while the arm
   * holds its hover.
   *
   * Refuses with `reach` (axis `target`) where the hover lies beyond the arm.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the digit, the target, the travel and
   *   the instants.
   * @returns The part.
   */
  export function press<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IPress<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.press", "L32", [context, props]);
  }

  /**
   * The digits assigned to a sequence of notes by dynamic programming over a
   * cost of span, crossing and wrist travel (Parncutt et al. 1997), ties
   * broken by digit index, so the assignment is deterministic.
   *
   * @param context The occurrence's context.
   * @param props The hand and the notes.
   * @returns One assignment per note, in note order.
   */
  export function fingering(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IFingering,
  ): readonly IAutoMovieMotionHumanHand.IAssignment[] {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.fingering", "L32", [context, props]);
  }
}
