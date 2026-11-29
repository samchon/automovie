import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * A hand that grips a site: reaches it, closes the digits on it, moves it
 * through stages, and opens; the grip resolved at a second; the freedom a
 * gripped site leaves; the width across a grasp; and a gripping hand that
 * drives a mechanism.
 *
 * A site is any entity's: a prop's affordance, or a performer's touch site (a
 * partner's palm in a handshake), whose colliders the closure reads. The
 * digits close on the solid, never authored. With `take`, the closure stores
 * the custody offset inverse(hand)·prop, so the prop travels with the hand
 * until `AutoMovieMotionHumanCustody` hands it on, sets it down or regrips it.
 * Every grip claims its site for the hand (`IAutoMovieMotionSlot`).
 */
export namespace AutoMovieMotionHumanGrip {
  /**
   * A hand that reaches a site, closes on it at `at`, moves through `stages`
   * and opens at `release`.
   *
   * The arm reaches the grip socket as `AutoMovieMotionHumanReach.arm` does.
   * The hand preshapes on the way, peaking at the defaults key
   * `grip.preshapePeak` of the transport (Jeannerod 1984). The contact holds
   * with the freedom the site leaves (`freedom`). With `use`, the grasp chosen
   * is one that also holds in the use's key pose. With `along`, the hand takes
   * a grip band at that share. Without `release`, the hold continues past the
   * action. The part claims the site, emits `grip` and `release` events and
   * opens a contact window.
   *
   * Refuses with `affordance` (axis `target`) for an unknown site or one with
   * no colliders; (axis `side`) when the hand holds another prop; (axis
   * `use`) when no grasp also holds in the use; and with `reach` as
   * `AutoMovieMotionHumanReach.arm` does.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand, the instants, the stages and the options.
   * @returns The part.
   */
  export function on<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanGrip.on", "L28b", [context, props]);
  }

  /**
   * The grip on a site resolved at a second: the arm's goal, the digit
   * goals, the aperture on the way, the closed hand's bar line, and the
   * discrete alternatives where one grip cannot hold.
   *
   * Refuses as `on` does.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand, the grip kind and the second.
   * @returns The resolved grip.
   */
  export function at(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IAt,
  ): IAutoMovieMotionHumanGrip.IHeld {
    return pendingAuthoringMember("AutoMovieMotionHumanGrip.at", "L28b", [context, props]);
  }

  /**
   * The freedom a hand gripping a site has, from the site alone: a cylinder
   * about +X for a round bar, handle or rein in a power grip, sliding over its
   * length less the hand's breadth; a hook for a hook grip; a slab about +Y
   * for a flat palm on a surface; a sphere for a palm on a ball; fixed
   * otherwise.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand and the grip kind.
   * @returns The freedom, in the closed hand's frame.
   */
  export function freedom(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IFreedom,
  ): IAutoMovieMotionContactFreedom {
    return pendingAuthoringMember("AutoMovieMotionHumanGrip.freedom", "L28b", [context, props]);
  }

  /**
   * The width across a grasp, metres: the target width of an aimed approach
   * (`IAutoMovieMotionHumanPhases.IAimed.target`). A site's width is read from
   * its colliders; any other target's from the defaults key
   * `grip.width.<kind>` of the mechanism it names.
   *
   * @param context The occurrence's context.
   * @param props The target, the hand and the grip kind.
   * @returns The width, metres.
   */
  export function width(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IWidth,
  ): number {
    return pendingAuthoringMember("AutoMovieMotionHumanGrip.width", "L28b", [context, props]);
  }

  /**
   * A gripping hand that drives a mechanism: pressed along the target's +Y,
   * turned about it, slid along it, or swung about a hinge line; and, when the
   * target resolves to a joint, that joint's travel on `profile`
   * (`IAutoMovieMotionDrive`), the hand holding the moving site.
   *
   * A turned knob is turned centred in the forearm's pronation range
   * (Magermans et al. 2005); a lid's knob, its axis within 45 degrees of
   * vertical, is taken from above; a crank's knob spins free on its pin while
   * the hand orbits with its attitude kept.
   *
   * Refuses with `affordance` (axis `target`) for a site with no travel where
   * a joint is asked, with `parameter` (axis `mechanism`) beyond the joint's
   * range, and with `reach` as `AutoMovieMotionHumanReach.arm` does.
   *
   * @param context The occurrence's context.
   * @param props The target, the hand surface, the mechanism, the profile and
   *   the instants.
   * @returns The part.
   */
  export function drive<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanGrip.drive", "L28b", [context, props]);
  }

  /**
   * How long a mechanism's drive takes at the defaults paces (`drive.press`,
   * `drive.turn`, `drive.slide`, `drive.swing`), seconds, so a law's phases
   * read it without arithmetic.
   *
   * @param context The occurrence's context.
   * @param props The mechanism.
   * @returns Seconds.
   */
  export function duration(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IDuration,
  ): number {
    return pendingAuthoringMember("AutoMovieMotionHumanGrip.duration", "L28b", [context, props]);
  }
}
