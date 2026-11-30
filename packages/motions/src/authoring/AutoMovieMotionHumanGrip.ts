import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { AutoMovieMotionHumanGripOn } from "../compose/internal/AutoMovieMotionHumanGripOn";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";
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
   * A hand holding a prop's affordance at one second: where the wrist goes,
   * how the hand is turned, how its digits close, and what it may turn
   * freely, read from the prop's displayed frame at that second.
   *
   * Use it in a law or an owner that places the hand itself, or that needs
   * the grasp to judge it (a carry's hold, a shared carry's second hand, a
   * set-down's last frame). For a hand that also reaches, holds through
   * stages and lets go, use `on`, which reads this at every second. For only
   * the freedom, use `freedom`.
   *
   * Inputs:
   *
   * - `target`: the affordance, as a site on a prop (`entity` the prop's
   *   subject, `site` the affordance id).
   * - `side`: the gripping hand.
   * - `grip`: the grip kind; the affordance's own `grip` when absent.
   * - `seconds`: seconds since the action's start, the instant the prop's
   *   frame is read at.
   *
   * Result (`IAutoMovieMotionHumanGrip.IHeld`):
   *
   * - `goal`: the wrist where the grip socket lies on the affordance point,
   *   the palm facing into the part along its approach and the wrapped axis
   *   along the fingers (the affordance kinds' frame convention). The contact
   *   is the grasped part's centre in the hand's rest frame, and the freedom
   *   is `freedom`'s. The elbow hint hangs a forearm's length below the
   *   wrist, so the arm planner bends the elbow down unless the law gives
   *   its own hint.
   * - `closure`: the digits closed on the prop's solids at that grasp by
   *   `AutoMovieMotionHumanHand.closed` (proximal to distal until each
   *   phalanx first touches, Miller and Allen 2004; the fingers before the
   *   thumb in a power grip, Napier 1956). Every gap is at least 0.
   * - `aperture`: the grasped width, metres, the opening the hand preshapes
   *   to on the way (Jeannerod 1984).
   * - `line`: for a grip whose freedom turns about the part's axis (a round
   *   bar or handle in a power or hook grip), that axis through the contact,
   *   in the hand's rest frame. None otherwise.
   * - `candidates`: absent. The grip asked is resolved as it is.
   *
   * Skill and seed change nothing: the grasp is a function of the prop's
   * frame and the body.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand, the grip kind and the second.
   * @returns The resolved grip.
   * @throws {AutoMovieMotionHumanRefusal} With kind `reach`, axis
   *   `affordance`: for a site that names no prop, give the prop's subject
   *   as `target.entity`; for a prop that declares no such affordance, name
   *   one it declares; for a prop with no collider shapes, give the prop
   *   its shapes; and for a grasp where a closing digit would end inside the
   *   part, choose another grip kind or affordance.
   */
  export function at(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IAt,
  ): IAutoMovieMotionHumanGrip.IHeld {
    const subject: string = propOf(props.target);
    const wrist: number = context.body.measure.forearm;
    const read: AutoMovieMotionHumanGripOn.IHeld = AutoMovieMotionHumanGripOn.at(
      context,
      context.body,
      {
        subject,
        affordance: props.target.site,
        side: props.side,
        ...(props.grip === undefined ? {} : { kind: props.grip }),
        bend: { x: 0, y: 0, z: 0 },
      },
      props.seconds,
    );
    const goal: IAutoMovieHumanLimbGoal = {
      ...read.goal,
      bend: {
        x: read.goal.point.x,
        y: read.goal.point.y - wrist,
        z: read.goal.point.z,
      },
    };
    const closure: IAutoMovieMotionHumanGrip.ICloseResult =
      AutoMovieMotionHumanHand.closed(context.body, {
        side: props.side,
        grip: props.grip ?? read.target.grip,
        hand: { point: goal.point, rotation: goal.rotation! },
        colliders: read.target.colliders,
      });
    const inside: [string, number] | undefined = Object.entries(
      closure.gaps,
    ).find(([, gap]: [string, number | undefined]): boolean => (gap ?? 0) < 0) as
      | [string, number]
      | undefined;
    if (inside !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "affordance",
        value: props.target.site,
        feasible: null,
        reason: `the ${inside[0]} would close ${(-inside[1] * 1000).toFixed(1)} mm inside the part`,
        fix: "choose another grip kind or affordance",
      });
    const free: IAutoMovieMotionContactFreedom | undefined = goal.freedom;
    return {
      goal,
      closure,
      aperture: read.aperture,
      ...(free !== undefined &&
      (free.type === "cylinder" || free.type === "hook") &&
      goal.contact !== undefined
        ? { line: { point: goal.contact, axis: free.axis } }
        : {}),
    };
  }

  /**
   * The turns, and slides, a hand gripping a prop's affordance may take
   * without breaking its hold, read from the affordance alone.
   *
   * Use it to put the freedom on a goal of your own
   * (`IAutoMovieHumanLimbGoal.freedom`) when a law places the hand itself
   * rather than through `on`, which already applies it. To declare a freedom
   * the affordance does not imply (a palm on a ball, a phone on the ear),
   * write the `IAutoMovieMotionContactFreedom` directly.
   *
   * Inputs:
   *
   * - `target`: the affordance, as a site on a prop (`entity` the prop's
   *   subject, `site` the affordance id).
   * - `side`: the gripping hand.
   * - `grip`: the grip kind; the affordance's own `grip` when absent.
   *
   * Result, by the affordance and the grip:
   *
   * - a round section (`symmetry: "round"`) in a `power` grip: a `cylinder`
   *   about the affordance's +X, carried into the closed hand's frame. With a
   *   declared `length`, it slides along the bar by half of the length less
   *   the hand's breadth each way. Without one, it holds its place on the bar;
   * - a round section in a `hook` grip: a `hook` about +X. The bar may lie up
   *   to 45 degrees off square across the fingers, about the palm's normal;
   * - a `surface`, `ledge` or `stack-top` with no grip kind of its own, under
   *   a flat palm: a `slab` free to spin the whole way round about the palm's
   *   normal;
   * - anything else: `fixed`.
   *
   * Directions are in the hand's rest frame, as the goal reads them. The
   * result does not depend on the second, since the hand and the affordance
   * turn together. Skill and seed change nothing.
   *
   * The hook's diagonal follows rowing coaching practice (row2k, "The Grip";
   * British Rowing, "Get a grip", 2011): a sculler's forearm meets the
   * handle at about 40 to 45 degrees at the catch, with the fingers hooked
   * and the wrist flat.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand and the grip kind.
   * @returns The freedom, in the hand's rest frame.
   * @throws {AutoMovieMotionHumanRefusal} With kind `reach`, axis
   *   `affordance`, for a site that names no prop: give the prop's subject as
   *   `target.entity`. Also for a prop that declares no such affordance:
   *   name an affordance the prop declares.
   */
  export function freedom(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IFreedom,
  ): IAutoMovieMotionContactFreedom {
    const subject: string = propOf(props.target);
    // The freedom is in the closed hand's frame, where it is the same at every
    // second, so the grip at the action's start is read.
    return (
      AutoMovieMotionHumanGripOn.at(
        context,
        context.body,
        {
          subject,
          affordance: props.target.site,
          side: props.side,
          ...(props.grip === undefined ? {} : { kind: props.grip }),
          bend: { x: 0, y: 0, z: 0 },
        },
        0,
      ).goal.freedom ?? { type: "fixed" }
    );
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

/**
 * The prop a gripped site lies on, refused for a site that names none.
 */
function propOf(target: IAutoMovieMotionFrameTarget.ISite): string {
  if (target.entity !== undefined) return target.entity;
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "affordance",
    value: target.site,
    feasible: null,
    reason: "the site names no prop, so no affordance can be read",
    fix: "give the prop's subject as target.entity",
  });
}
