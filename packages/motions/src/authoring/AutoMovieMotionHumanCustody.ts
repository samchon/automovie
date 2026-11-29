import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Who holds a prop and where it goes: the custody offset stored at a grip's
 * closure, carried until a command sets the prop down, wears it, mounts it,
 * hands it on or regrips it (motion laws, contacts.md "Held objects").
 *
 * A held prop's world pose is the holding hand's displayed pose times the
 * stored offset at every second, while a carrier, a mount or another action
 * moves the body. A hand that holds a prop is refused for anything else until
 * a custody command releases it. At a hand-over both hands hold while the
 * prop's pose blends from giver to receiver, and the giver opens only after
 * the receiver's grip has closed, `handover.overlap` later.
 */
export namespace AutoMovieMotionHumanCustody {
  /**
   * The holder of a prop at a second and its stored offset; null when no hand
   * holds it.
   *
   * @param context The occurrence's context.
   * @param props The prop and the second.
   * @returns The custody, or null.
   */
  export function held(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IHeld,
  ): IAutoMovieMotionHumanCustody.ICustody | null {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.held", "L28b", [context, props]);
  }

  /**
   * A prop's mass, kilograms: from its entity bodies, else `fallback`, else
   * 0.09 kg. A law passes it as `AutoMovieMotionHumanDefaults.value`'s `load`.
   *
   * @param context The occurrence's context.
   * @param props The prop and the fallback.
   * @returns Kilograms.
   */
  export function mass(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IMass,
  ): number {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.mass", "L28b", [context, props]);
  }

  /**
   * A held prop carried through a window, turned with the hand or kept
   * upright with its yaw free (solved in the wrist).
   *
   * Refuses with `affordance` (axis `prop`) for a prop the hands do not hold.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hands, the orientation and the window.
   * @returns The part.
   */
  export function carry<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ICarry<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.carry", "L28b", [context, props]);
  }

  /**
   * A held prop set to rest, worn or mounted: the hand goal derived from the
   * destination pose and the stored offset (with `via`, the prop's own socket
   * laid on the destination), custody passing at `at` as the hand opens. A
   * wear with no offset keeps the item where the hand lays it, the hand set
   * from above when the destination faces up within `place.upward` and laid
   * against its normal otherwise. A `bond` keeps a slack tie afterwards.
   *
   * Refuses with `affordance` (axis `prop`) for a prop the hand does not hold,
   * and with `reach` as `AutoMovieMotionHumanReach.arm` does.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the destination and the instants.
   * @returns The part.
   */
  export function place<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IPlace<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.place", "L28b", [context, props]);
  }

  /**
   * A held prop handed to another performer at a shared meeting. Both hands
   * hold while the prop's pose blends from giver to receiver; the giver opens
   * only after the receiver's grip has closed, `handover.overlap` later; the
   * shared hold lasts `handover.hold`, scaled by the prop's mass. A
   * `withdraw` or `decline` outcome keeps the prop with the giver.
   *
   * Refuses with `affordance` (axis `prop`) when the giver does not hold the
   * prop, and with `participant` (axis `meeting`) when the receiver performs
   * no matching `receive`.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the meeting, the outcome and the stages after.
   * @returns The part.
   */
  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IGive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.give", "L28b", [context, props]);
  }

  /**
   * A prop taken at a shared meeting: the free site gripped at the meeting's
   * receiver frame and custody taken at closure, then the stages after (the
   * carrying posture).
   *
   * Refuses with `participant` (axis `meeting`) when the giver performs no
   * matching `give`.
   *
   * @param context The occurrence's context.
   * @param props The prop, the site, the hand, the meeting, the outcome and the stages after.
   * @returns The part.
   */
  export function receive<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IReceive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.receive", "L28b", [context, props]);
  }

  /**
   * A held prop moved along an authored path of poses, minimum-jerk between
   * keys: the lead hand rigid through custody, a supporting hand on a live
   * site of the prop with its freedom (a slide along a shaft).
   *
   * Refuses with `affordance` (axis `prop`) for a prop the lead hand does not
   * hold, and with `reach` where a key lies beyond either arm.
   *
   * @param context The occurrence's context.
   * @param props The prop, the path, its frame, the hands and the orientation.
   * @returns The part.
   */
  export function move<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IMove<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.move", "L28b", [context, props]);
  }

  /**
   * A held prop moved within one hand to another grip: twisted with the hand
   * about the prop's axis, shifted in a still hand, or rolled across the
   * fingers; the digits re-close at the new grip, the prop's pose moving
   * minimum-jerk with slerp between the grips.
   *
   * Refuses with `affordance` (axis `target`) for a site the hand cannot
   * grip from the old grip.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the new site, the move and the window.
   * @returns The part.
   */
  export function regrip<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IRegrip<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.regrip", "L28b", [context, props]);
  }

  /**
   * The look-ahead demands a set-down makes of the grip taken earlier (both
   * sockets aligned, a resting attitude), derived from the same destination
   * `place` uses. A law's `demands` calls it.
   *
   * @param ahead The look-ahead of the law that will set the prop down.
   * @param props The prop, the hand, the destination and the socket.
   * @returns The demands.
   */
  export function demands(
    ahead: IAutoMovieMotionHumanActionLaw.IAhead,
    props: IAutoMovieMotionHumanCustody.IDemands,
  ): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
    return pendingAuthoringMember("AutoMovieMotionHumanCustody.demands", "L28b", [ahead, props]);
  }
}
