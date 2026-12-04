import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanMeetingKindHand,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanMeetingKind } from "../compose/internal/motionHumanMeetingKind";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHoldMesh } from "../posture/internal/HumanHoldMesh";
import { prepareHumanFramePoint } from "../posture/internal/prepareHumanFramePoint";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { HumanClasp } from "./internal/HumanClasp";
import { humanMeetingClaspForward } from "./internal/humanMeetingClaspForward";
import { prepareHumanMeetingLink } from "./internal/prepareHumanMeetingLink";
import { prepareHumanMeetingLinkPair } from "./internal/prepareHumanMeetingLinkPair";
import { prepareHumanMeetingTabletop } from "./internal/prepareHumanMeetingTabletop";

/**
 * What the performers of one meeting read in common: the meeting's key pose
 * adapted to their own bodies.
 *
 * Every role's law reads the same record. A meeting's record is a pure function
 * of the bodies and the meeting, never of which role asks first, so no law
 * derives its partner's side of a contact.
 */
export namespace AutoMovieMotionHumanMeeting {
  /**
   * The contacts made together, as data: each kind's roles, each role's
   * contact (a hand surface at a height band, or a site of its own body) and
   * the timing of the approach and the dwell. `share` evaluates an entry, so
   * a law names a kind and computes nothing of it.
   *
   * The table is closed and grows additively. Each entry names its sources;
   * a value no study settles yet is provisional and names the measurement
   * that would settle it.
   */
  export const KINDS: Readonly<
    Record<IAutoMovieMotionHumanMeeting.Kind, IAutoMovieMotionHumanMeeting.IKind>
  > = {
    handshake: {
      roles: [
        {
          name: "initiator",
          contact: hand("palm", "flat", "waist", "medial"),
        },
        {
          name: "responder",
          contact: hand("palm", "flat", "waist", "medial"),
        },
      ],
      timing: {
        width: 0.05,
        dwell: hold("meeting.handshake.hold", 1.5, 2.5, {
          type: "provisional",
          missing:
            "a handshake's clasp duration by greeting experience, from video coding of greetings",
        }),
      },
      source:
        "palms clasped vertically at waist height between the two bodies, each turned toward the body's midline; equal share of both reaches; a pump of 25 mm about the clasp (provisional: the pump's amplitude, from motion capture of handshakes)",
      amplitude: 0.025,
    },
    highFive: {
      roles: [
        {
          name: "initiator",
          contact: hand("palm", "flat", "crown", "partner"),
        },
        {
          name: "responder",
          contact: hand("palm", "flat", "crown", "partner"),
        },
      ],
      timing: {
        width: 0.05,
        dwell: rebound("meeting.highFive.contact", 0.08, 0.05, {
          type: "provisional",
          missing:
            "the palm-to-palm contact time of a high five, from high-speed video",
        }),
      },
      source:
        "raised open palms struck together above the head along the line between the bodies; the contact rebounds",
    },
    lowFive: {
      roles: [
        {
          name: "initiator",
          contact: hand("palm", "flat", "hip", "up"),
        },
        {
          name: "responder",
          contact: hand("palm", "flat", "hip", "down"),
        },
      ],
      timing: {
        width: 0.05,
        dwell: rebound("meeting.lowFive.contact", 0.08, 0.05, {
          type: "provisional",
          missing:
            "the palm-to-palm contact time of a low five, from high-speed video",
        }),
      },
      source:
        "the initiator holds a palm up at hip height and the responder slaps down onto it; the contact rebounds",
    },
    fistBump: {
      roles: [
        {
          name: "initiator",
          contact: hand("fist", "fist", "chest", "partner"),
        },
        {
          name: "responder",
          contact: hand("fist", "fist", "chest", "partner"),
        },
      ],
      timing: {
        width: 0.05,
        dwell: rebound("meeting.fistBump.contact", 0.1, 0.06, {
          type: "provisional",
          missing:
            "the knuckle contact time of a fist bump, from high-speed video",
        }),
      },
      source:
        "closed fists met knuckle to knuckle at chest height along the line between the bodies; the contact rebounds",
    },
    kissHand: {
      roles: [
        {
          name: "presenter",
          contact: hand("handBack", "flat", "chest", "partner"),
        },
        { name: "kisser", contact: { type: "site", region: "mouth" } },
      ],
      timing: {
        width: 0.05,
        dwell: hold("meeting.kissHand.hold", 1.2, 0.8, {
          type: "provisional",
          missing:
            "the lip contact time of a hand kiss, from video coding of formal greetings",
        }),
      },
      source:
        "the presented hand held back up at chest height; the kisser bows from the hips to bring the lips onto it",
    },
    toast: {
      roles: [
        {
          name: "initiator",
          contact: hand("grip", "relaxed", "chest", "partner"),
        },
        {
          name: "responder",
          contact: hand("grip", "relaxed", "chest", "partner"),
        },
      ],
      timing: {
        width: 0.05,
        dwell: rebound("meeting.toast.contact", 0.15, 0.1, {
          type: "provisional",
          missing:
            "the rim-to-rim contact time of a toast, from high-speed video",
        }),
      },
      source:
        "held glasses touched together at chest height between the bodies; the clink rebounds",
    },
    handover: {
      roles: [
        {
          name: "giver",
          contact: hand("grip", "relaxed", "waist", "down"),
        },
        {
          name: "receiver",
          contact: hand("palm", "flat", "waist", "up"),
        },
      ],
      timing: {
        width: 0.05,
        dwell: hold("meeting.handover.hold", 0.6, 0.4, {
          type: "provisional",
          missing:
            "the both-hands holding time of a handover, from motion capture of object transfers",
        }),
      },
      source:
        "the object passed at waist height between the bodies, the receiver's palm up beneath the giver's grip; equal share of both reaches (Basili et al. 2009, handovers meet near the middle)",
    },
    relayPass: {
      roles: [
        {
          name: "incoming",
          contact: hand("grip", "relaxed", "waist", "down"),
        },
        {
          name: "outgoing",
          contact: hand("palm", "flat", "hip", "up"),
        },
      ],
      timing: {
        width: 0.05,
        dwell: hold("meeting.relayPass.hold", 0.3, 0.15, {
          type: "provisional",
          missing:
            "the both-hands holding time of a relay baton exchange, from video of relay changeovers",
        }),
      },
      source:
        "the baton passed from the incoming runner's grip down onto the outgoing runner's palm, held up behind and below its shoulder, at hip height on the line between the runners (the upsweep and downsweep passes of relay coaching; provisional: the exchange's height and hold, from video of relay changeovers)",
    },
    backToBack: {
      roles: [
        { name: "first", contact: { type: "site", region: "upperBack" } },
        { name: "second", contact: { type: "site", region: "upperBack" } },
      ],
      timing: {
        width: 0.05,
        dwell: hold("meeting.backToBack.hold", 3, 3, {
          type: "provisional",
          missing:
            "how long two seated people rest back to back, from video of the pose",
        }),
      },
      source:
        "two seated bodies' upper backs on the upright plane halfway between them, each leaning its share of the load onto the other (provisional: the contact's height and hold)",
    },
    armWrestle: {
      roles: [
        { name: "first", contact: hand("palm", "flat", "chest", "medial") },
        { name: "second", contact: hand("palm", "flat", "chest", "medial") },
      ],
      timing: {
        width: 0.05,
        dwell: hold("meeting.armWrestle.hold", 0, 0, {
          type: "provisional",
          missing:
            "an authored dwell when the tabletop pose is held past its key",
        }),
      },
      source:
        "an authored palm-to-palm key on two seated bodies, with each elbow supported at its declared material point",
    },
  };

  /**
   * Give every performer of a contact made together (a hand-over, a handshake,
   * a high five) the same meeting: where each contact is, which way it faces,
   * and when the performers meet.
   *
   * Use it in each role's law of a two-person contact, so no law guesses its
   * partner's side. To adapt a whole two-person key pose to both bodies (an
   * embrace, a lift), use `mesh` on the meeting this returns. Use `link` to
   * carry a hand on an already placed partner's body region during travel.
   *
   * `kind` selects an entry in `KINDS`. Every role's law supplies the same
   * list of role names, performers and contacting hands. Each name and
   * performer occurs once, and this performer plays one role. `prop` names
   * the prop being passed or touched, when applicable. `time` sets the
   * earliest film second of contact and defaults to the natural arrival.
   * `hold` gives the dwell in seconds and defaults to the entry's dwell at
   * the roles' skills.
   *
   * For meetings with a hand contact, the acting shoulder is the pivot and
   * the arm's reach extends to the palm's middle. In `kissHand`, the mouth
   * pivots about the hips as the kisser bows. The contact lies at the mean
   * hand-band height in the vertical plane through the pivots. It uses the
   * same share of both arms' reach or lies on the bowing role's sphere.
   * Each surface faces as its entry declares. The approach reads
   * `AutoMovieMotionHumanVariation.accuracy` at each role's skill and the
   * entry's width. Contact starts at the slower arrival and lasts for the
   * longest dwell.
   *
   * Every role reads the same `meeting`, whichever plans first. Its `frames`
   * lie at each role's contact point in world space, with the meeting heading
   * turned so `+Y` matches the role's outward normal. A solid handshake turns
   * each palm's `+Z` from level toward its partner to the fitted clasp. The
   * return gives the kind's amplitude when it declares one.
   * `time` is the contact
   * second since this action's start. With only one performer named, the
   * meeting gives default targets ahead of that performer.
   * `backToBack` places the two upper-back targets on the same vertical plane,
   * each at its own height. The acting laws own the lean and support windows.
   * `armWrestle` fits one fixed key from both seated entries. The author
   * gives the world clasp frame and the finite face whose origin each elbow
   * bears on at its seated entry. The arms reach the frame simultaneously,
   * with the seated bases fixed. Its dwell defaults to zero.
   *
   * - `participant` on `roles` when this performer plays no role. Assign it
   *   one of the meeting's roles.
   * - `participant` on `roles[i].subject` for an unavailable performer or one
   *   who already plays another role. Name a distinct performer of this
   *   performance.
   * - `parameter` on `roles[i].name` for an unknown or repeated role. Name
   *   each role of the kind once.
   * - `reach` on `roles` when the contact lies beyond a hand role's reach or
   *   a bowing role stands too close or too far for its band. Use the feasible
   *   floor gap in the refusal.
   * - `affordance` on `elbows.<role>` for an unavailable, moving or missed
   *   tabletop support. Place the seated elbow on the declared face first.
   *
   * Each role's approach and dwell read its skill with no random draw.
   *
   * Source: the shared-contact rule of the motion laws (contacts between
   * performers), computed once for all roles; Fitts's law for the approach
   * (Fitts 1954); each entry's own sources.
   *
   * @example
   *   // Each partner's law names the same roles; this one is the initiator.
   *   const shared = AutoMovieMotionHumanMeeting.share(context, {
   *     kind: "handshake",
   *     roles: [
   *       { name: "initiator", subject: context.subject, side: "right" },
   *       { name: "responder", subject: partner, side: "right" },
   *     ],
   *   });
   *   const palm = shared.frames.initiator; // where this right palm meets
   *   const time = shared.time; // when, since this action's start
   *
   * @param context The occurrence's context.
   * @param props The kind, its roles, the prop, the given second and the hold.
   * @returns The meeting, each role's contact frame and the contact's second.
   * @throws {AutoMovieMotionHumanRefusal} `participant`, `parameter`,
   *   `affordance` or `reach`, as above.
   */
  export function share(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.IShare,
  ): IAutoMovieMotionHumanMeeting.IShared {
    const own: number = props.roles.findIndex(
      (role: IAutoMovieMotionHumanMeeting.IShareRole): boolean =>
        role.subject === context.subject,
    );
    if (own === -1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "roles",
        value: props.roles,
        reason: `no role of the meeting is played by ${context.subject}`,
        fix: "give the acting performer one of the meeting's roles",
      });
    const names: Set<string> = new Set();
    const subjects: Set<string> = new Set();
    props.roles.forEach(
      (role: IAutoMovieMotionHumanMeeting.IShareRole, index: number): void => {
        if (names.has(role.name))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `roles[${index}].name`,
            value: role.name,
            reason: `the meeting already has a role named "${role.name}"`,
            fix: "give each meeting role once",
          });
        if (subjects.has(role.subject))
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: `roles[${index}].subject`,
            value: role.subject,
            reason: `${role.subject} already plays a role in the meeting`,
            fix: "name a different performer for each role",
          });
        names.add(role.name);
        subjects.add(role.subject);
      },
    );
    const partners: IAutoMovieMotionHumanActionContext.IPartner[] = props.roles
      .filter(
        (_: IAutoMovieMotionHumanMeeting.IShareRole, i: number): boolean =>
          i !== own,
      )
      .map(
        (
          role: IAutoMovieMotionHumanMeeting.IShareRole,
        ): IAutoMovieMotionHumanActionContext.IPartner => ({
          role: role.name,
          subject: role.subject,
        }),
      );
    const entry: IAutoMovieMotionHumanMeeting.IKind = KINDS[props.kind];
    const window: IAutoMovieMotionMeeting.IWindow | undefined =
      props.kind === "armWrestle" ? undefined : props.window;
    const time: number | undefined = window?.start ?? props.time;
    const hold: number | undefined =
      window?.start !== undefined && window.end !== undefined
        ? window.end - window.start
        : props.hold;
    const declared: IAutoMovieMotionMeetingKind = motionHumanMeetingKind(
      context,
      entry,
      hold === undefined ? props : { ...props, hold },
    );
    const kind: IAutoMovieMotionMeetingKind =
      props.kind === "armWrestle"
        ? prepareHumanMeetingTabletop(context, props, declared)
        : declared;
    let meeting: IAutoMovieMotionMeeting;
    try {
      // A given second only starts the meeting (the window's `from`); the
      // kind's timing parts the roles after its dwell, the given hold or the
      // entry's. A window `to` would overwrite that dwell with the second the
      // contact is left.
      meeting = context.meeting(
        kind,
        props.roles[own]!.name,
        partners,
        time === undefined ? undefined : { start: time },
      );
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) throw error;
      // The context throws a plain error for a performer it cannot find; the
      // role that names it is the input at fault.
      const index: number = props.roles.findIndex(
        (role: IAutoMovieMotionHumanMeeting.IShareRole): boolean =>
          String(error).includes(role.subject),
      );
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: index === -1 ? "roles" : `roles[${index}].subject`,
        value: props.roles,
        reason: error instanceof Error ? error.message : String(error),
        fix: "name a performer of this performance in each of the meeting's roles",
      });
    }
    // A role reads the meeting its partner planned at the partner's own
    // start; a contact that falls before this action starts cannot be met by
    // it.
    if (meeting.instants.stroke < context.offset)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "roles",
        value: meeting.instants.stroke,
        feasible: {
          kind: "range",
          minimum: context.offset,
          maximum: null,
          unit: "s",
        },
        reason: `the ${props.kind}'s contact falls at ${meeting.instants.stroke.toFixed(3)} s, as its partner planned it, ${(context.offset - meeting.instants.stroke).toFixed(3)} s before ${context.subject}'s action starts at ${context.offset.toFixed(3)} s`,
        fix: "start this action earlier, or have the partner's action wait for it (sync it on this performer's preceding action)",
      });
    if (props.kind === "armWrestle") {
      if (meeting.tabletop === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "roles",
          value: props.roles,
          reason: "both seated performers must be included in the tabletop fit",
          fix: "play both roles in the same meeting",
        });
      return {
        meeting,
        frames: meeting.tabletop.frames,
        elbows: meeting.tabletop.elbows,
        time: meeting.instants.stroke - context.offset,
      };
    }
    const heading: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        meeting.frame.yaw,
      );
    // The meeting keeps its contacts and normals in its own frame; each
    // role's frame is in the world.
    const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanFramePoint(meeting.frame);
    const arc: (normal: IAutoMovieVector3) => IAutoMovieQuaternion =
      prepareArc();
    const frames: Record<string, IAutoMovieRigidTransform> = {};
    for (const [name, local] of Object.entries(meeting.contacts)) {
      const normal: IAutoMovieVector3 | undefined = meeting.normals?.[name];
      const world: IAutoMovieVector3 | undefined =
        normal === undefined
          ? undefined
          : AutoMovieEngineQuaternion.rotateVector(heading, normal);
      const turn: number | undefined = meeting.turns?.[name];
      frames[name] = {
        position: place(local),
        rotation:
          world === undefined
            ? heading
            : props.kind === "handshake" && turn !== undefined
              ? claspRotation(
                  world,
                  props.roles.find((role) => role.name === name)!.side,
                  turn,
                )
              : AutoMovieEngineQuaternion.multiply(arc(world), heading),
      };
    }
    return {
      meeting,
      frames,
      time: meeting.instants.stroke - context.offset,
      ...(meeting.turns === undefined ? {} : { turns: meeting.turns }),
      ...(entry.amplitude === undefined ? {} : { amplitude: entry.amplitude }),
    };
  }

  /** Read the shared seconds from contact to release for either role. */
  export function dwell(shared: IAutoMovieMotionHumanMeeting.IShared): number {
    return shared.meeting.instants.relax - shared.meeting.instants.stroke;
  }

  /**
   * Fit two same-side palms around an authored contact and prepare the first hand.
   *
   * Stage the two bodies at the contact with opposed palm normals and distinct
   * subject ids. The fit tests turns in each palm's plane at the contact and
   * at both ends of its vertical travel. It prefers reachable turns in the
   * lowest attained RULA upper-arm band. A pair whose open digits clear both
   * forearms ranks ahead of an intersecting pair. If none clears, the result
   * gives the least penetration as negative clearance. If an arm has no
   * reachable turn, its fits still participate in the ranking.
   *
   * The turns and any finger closure use subject order. With `close`, the
   * first subject closes against the other open hand, then the other closes
   * against that closed hand. `close: false` returns the selected hand open.
   * The result fixes the wrist at the contact and carries its arm reference.
   * The caller owns timing, contact windows and the motion between keys.
   *
   * @param props The entered hands, contact and vertical reach reserve.
   * @returns The first input hand's wrist and fingers, and the pair's clearance.
   */
  export function clasp(
    props: IAutoMovieMotionHumanMeeting.IClasp,
  ): IAutoMovieMotionHumanMeeting.IClasped {
    const { side, point, amplitude, hands: [hand, partner] }:
      IAutoMovieMotionHumanMeeting.IClasp = props;
    const mine: HumanClasp.IHand = {
      ...hand,
      offered: HumanClasp.open(hand.body, side),
    };
    const theirs: HumanClasp.IHand = {
      ...partner,
      offered: HumanClasp.open(partner.body, side),
    };
    const choice: HumanClasp.IChoice = HumanClasp.prepareChoose(
      side,
      mine,
      theirs,
    )(point, amplitude);
    const { wrist, reference, turn } = choice.mine;
    return {
      wrist,
      reference,
      turn,
      clearance: choice.clearance,
      offered: mine.offered,
      fingers: props.close
        ? HumanClasp.prepareClose(side, mine, theirs)(choice)
        : mine.offered,
    };
  }

  /**
   * Keep a hand on an already placed partner's body region during travel.
   *
   * Use `lead` over the performer's prepared walking or dancing base. With
   * `follow`, name the partner's earlier `anchor` and begin the hold at its
   * first toe-off. The performer follows the complete straight, grounded
   * walk of an identical rig from matching plants, delayed by `delay` or the
   * seeded touch reaction. The hold must cover the delayed final foot plant.
   * Plan the partner first, with the receiving regions free of this hold.
   * Each hand hold uses a different hand and names a region on `partner`.
   * The palm is the default surface. The back of the hand and wrist are also
   * supported when the rig places them on the hand bone. A `grip` may name the
   * grip socket and adds a closing finger shape. A `bear` places the chosen
   * surface without adding a finger shape or a load.
   *
   * The arm holds the surface on the live region from `start` up to `end`, or
   * through the action's final sample if `end` is omitted. The wrist's attitude
   * at closure is carried in the site's frame. Preparation fits and checks
   * the hold boundaries, the phase keys, and the toe-offs and heel strikes
   * supplied by the prepared base and the follow schedule. Playback uses the
   * prepared limb curves and the partner's current frame. Keep the site
   * reachable between keys and author any approach or return separately.
   *
   * A single segment `bear` in role `lead` retains the staged posterior elbow
   * surface, forearm midpoint or sternum without carrying weight. The sternum
   * meets the partner's `upperBack` and needs a prepared base beneath the
   * command that holds the displayed root and joints.
   * Give the partner's earlier standing action as `anchor` and keep both poses
   * still on their ground plants through the hold. The staged surfaces must
   * touch and face each other within the film bounds. Author the approach and
   * departure around the hold.
   *
   * These sites can also bear during a shared world translation.
   * Give each performer its own complete unplanted base with fixed joints
   * and root attitude. Put the bearing performer's base beneath the command
   * and anchor the partner's earlier placed base. The prepared world root
   * curves must carry both bodies by the same displacement through the hold
   * on the film clock. One affine or constant-acceleration cell can cover the
   * hold. A minimum-jerk sequence may span interior stops when both bodies
   * share the film stop times, world travel and relative positions at those
   * stops. The placed surfaces and colliders must meet at opening. The contact
   * carries zero load and adds no pose motion.
   *
   * Hand holds report `reach.margin` and `contact.touch`. Each admitted hold
   * publishes a person contact window. Only an omitted follower delay draws
   * from skill and seed.
   *
   * Sawers et al. (2017, doi:10.1186/s12984-017-0217-2) motivate keeping the
   * hands in contact during stepping. Charbonneau et al. (arXiv:2408.05301v3,
   * §§3.2, 4) separate the hand task from the stepping controller.
   *
   * @param context The occurrence's context.
   * @param props The partner, the holds, the role and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` for an unavailable or
   *   self partner or missing placed action, `parameter` for invalid timing,
   *   duplicate or unsupported holds, missing follower anchor, or spring
   *   compliance without a prepared pair, `base` for a mismatched gait or an
   *   uncertified placed bearing span,
   *   `affordance` for an occupied hand, missing site or segment collision, and
   *   `reach` for a missed key fit or staged contact.
   */
  export function link<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props:
      | IAutoMovieMotionHumanMeeting.ILink<Instant>
      | IAutoMovieMotionHumanMeeting.ILinkPairPart,
  ): IAutoMovieMotionHumanPreparedPart {
    if ("pair" in props) {
      const { leader, follower } = props.pair;
      const role: IAutoMovieMotionHumanMeeting.IPreparedLinkRole =
        context.subject === leader.subject ? leader : follower;
      if (
        role.subject !== context.subject ||
        role.body !== context.body ||
        role.offset !== context.offset
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "pair",
          value: context.subject,
          reason: "the link was prepared for two specific bodies on their action clocks",
          fix: "prepare the link pair with these two action entries",
        });
      return role.part;
    }
    return prepareHumanMeetingLink(context, props);
  }

  /**
   * Prepare both performers of a compliant link before placing their walks.
   *
   * The follower reuses the leader's complete native straight walk on a shared
   * rig, or supplies its own native walk with the same step order and times
   * relative to gait opening. The declared lag offsets the follower's footfalls
   * in either case. A damped spring eases their horizontal root separation
   * from its opening offset toward the authored rest offset, relative to the
   * independent walking motion. The offsets conserve the mass-weighted
   * horizontal centre of that gait. Each gait keeps its world-space foot paths. The
   * follower's hand closes on the leader's current site without a read back
   * from the leader into the follower. Place the leader first and use each
   * role's `link(context, { pair })` as its base.
   *
   * Refuses a cut gait, moving or elevated support, an insufficient hold or
   * an offset that would take a foot or the held site out of reach.
   *
   * @see {@link https://arxiv.org/html/2408.05301v3#S4.SS2 Charbonneau et al., separate stepping and hand impedance}
   */
  export function prepareLinkPair<Instant extends string>(
    props: IAutoMovieMotionHumanMeeting.ILinkPair<Instant>,
  ): IAutoMovieMotionHumanMeeting.IPreparedLinkPair {
    return prepareHumanMeetingLinkPair(props);
  }

  /**
   * When to wait until for another performer's or an entity's event: a receiver
   * opening its hand as the giver lets go, a rider rising as the horse's
   * diagonal lands.
   *
   * Use it to time this action's instant to a partner instead of a fixed delay.
   * To make the contact itself, use `share`.
   *
   * Inputs: `partner`, another action's anchor, or an entity (a horse, a door,
   * a vehicle) whose plan names the event; `event`, the event's name on the
   * partner action, or the instant's name on the entity's plan; `delay`, the
   * reaction delay in seconds added after it (absent: the performer's draw of
   * the generic reaction range, `AutoMovieMotionHumanVariation.reaction`).
   *
   * Result: a number, seconds since this action's start (negative when the
   * event falls before it). It is not a part.
   *
   * Refusals: `participant` (axis `partner`) when the partner's action has no
   * such event (its events are given as the alternatives) or the entity's plan
   * names no such instant; wait on one it has. It throws an `Error` when the
   * partner is neither an earlier action nor an entity of the performance.
   *
   * Variation: the absent delay is the performer's seeded reaction draw
   * (`AutoMovieMotionHumanVariation.reaction`).
   *
   * Source: event-timed coordination of the motion laws; the reaction delay is
   * the defaults table's.
   *
   * @param context The occurrence's context.
   * @param props The partner, its event and the delay.
   * @returns Seconds since this action's start.
   * @throws {AutoMovieMotionHumanRefusal} `participant`, as above.
   * @throws {Error} When the partner is neither an action placed earlier nor an
   *   entity of the performance.
   */
  export function wait(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.IWait,
  ): number {
    // Keyed by the partner's event, so waits on two events draw apart.
    const delay: number =
      props.delay ??
      AutoMovieMotionHumanVariation.reaction(context, {
        stimulus: `${props.partner}.${props.event}`,
      }).delay;
    let partner: IAutoMovieMotionHumanPlacedAction | undefined;
    try {
      partner = context.action(props.partner);
    } catch (error: unknown) {
      // Not an action's anchor: an entity's plan may name the event instead.
      if (context.entity === undefined) throw error;
    }
    if (partner === undefined) {
      const time: number | undefined = context.entity!(props.partner).instant(
        props.event,
      );
      if (time === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "partner",
          value: props.event,
          reason: `the entity ${props.partner}'s plan names no instant "${props.event}"`,
          fix: "wait on one of the entity plan's instants",
        });
      return time + delay - context.offset;
    }
    const event: IAutoMovieMotionEvent | undefined = partner.motion.events.find(
      (candidate: IAutoMovieMotionEvent): boolean =>
        candidate.name === props.event,
    );
    if (event === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: props.event,
        feasible: {
          kind: "alternatives",
          values: partner.motion.events.map(
            (candidate: IAutoMovieMotionEvent): string => candidate.name,
          ),
        },
        reason: `the partner's ${partner.name} has no event "${props.event}"`,
        fix: "wait on one of the partner action's events",
      });
    return (
      partner.offset + event.time + delay - context.offset
    );
  }

  /**
   * Give an animal, a vehicle or another entity a cue at an instant of the act:
   * a rider's leg aid that asks the horse to canter, a whip stroke, a call to a
   * dog.
   *
   * Use it for a signal another entity's own movement answers. The cue moves no
   * part of this body; pair it with the gesture that gives it (a heel pressed
   * in, an arm swung) from the owner that moves that limb.
   *
   * Inputs: `phases`, the act's phases; `entity`, the cued entity's id; `name`,
   * the cue in that entity's vocabulary (`legAid`, `whip`, `halt`); `at`, the
   * instant it is given.
   *
   * Result: a part that writes no track and reports no event or default; it
   * carries one cue (`IAutoMovieMotionHumanPreparedPart.cues`) at the
   * instant's second. The performance publishes it on the entity's cue track
   * before the entity's law plans, and that law admits it or refuses a change
   * no cue asked for.
   *
   * Refusals: none here; the entity's law refuses an unaided change.
   *
   * Variation: none.
   *
   * Source: riding aids as cue tracks (a transition admitted only when an aid
   * cues it).
   *
   * @param _context The occurrence's context, which a cue does not read.
   * @param props The phases, the entity, the cue's name and its instant.
   * @returns The part with the cue.
   */
  export function cue(
    _context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanMeeting.ICue,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanPart({
      cues: [
        {
          entity: props.entity,
          name: props.name,
          time: props.phases.time(props.at),
        },
      ],
    });
  }

  /**
   * Adapt a meeting's key pose to its performers' bodies.
   *
   * Laplacian deformation of the interaction mesh (Ho, Komura and Tai 2010,
   * https://doi.org/10.1145/1778765.1778770) adapts the entire cast together.
   * A tetrahedral mesh over their joints records their spatial relationships.
   * Its deformation fits each body's bone lengths and every declared joint
   * offset. A group may replace a key offset and hold joints at fixed points
   * in the meeting's frame. Each solve begins at the reference pose.
   *
   * The key pose is placed in the meeting's frame and the result is in world
   * metres where the meeting stands. With the reference bodies and unchanged
   * constraints, the key pose is carried as authored. A law hands each role's
   * limb goals and hip shift to the commands that place its body.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context, which reads each role's body.
   * @param props The meeting, its ordered roles, the key pose, contacts and anchors.
   * @returns Each role's adapted pose.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, when a role repeats
   *   (`roles`), its key pose is absent (`pose.<role>`), a group edge names an
   *   unknown role or joins a role to itself, or an endpoint names an absent
   *   key joint (`contacts[i]` and its fields), or an anchor repeats or names
   *   an absent joint (`anchors[i]` and its fields); `participant`, when the
   *   meeting lacks a named role or the group repeats a performer (`roles[i]`);
   *   `reach` when the mesh cannot satisfy the combined fit (`pose`).
   */
  export function mesh(
    context: IAutoMovieMotionHumanActionContext,
    props:
      | IAutoMovieMotionHumanMeeting.IMesh
      | IAutoMovieMotionHumanMeeting.IGroupMesh,
  ): IAutoMovieMotionHumanMeeting.IMeshed {
    const roles: readonly string[] = props.roles;
    const index: ReadonlyMap<string, number> = new Map(
      roles.map((role: string, i: number): [string, number] => [role, i]),
    );
    if (index.size !== roles.length)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "roles",
        value: roles,
        reason: "a role occurs more than once",
        fix: "name each role once",
      });
    const keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[] = roles.map(
      (role: string): IAutoMovieMotionHumanMeeting.IMeshKey => key(props, role),
    );
    const seen: Set<string> = new Set();
    const bodies: readonly IAutoMovieMotionHumanBody[] = roles.map(
      (role: string, i: number): IAutoMovieMotionHumanBody => {
        const subject: string = meshSubject(props.meeting, role, i);
        if ("type" in props) {
          if (seen.has(subject))
            throw new AutoMovieMotionHumanRefusal({
              kind: "participant",
              axis: `roles[${i}]`,
              value: subject,
              reason: "the performer already takes another role in the group",
              fix: "assign distinct performers to the group's roles",
            });
          seen.add(subject);
        }
        return subject === context.subject
          ? context.body
          : context.performer(subject).body;
      },
    );
    const contacts: readonly HumanHoldMesh.IContact[] =
      "type" in props
        ? props.contacts.map(
            (
              edge: IAutoMovieMotionHumanMeeting.IGroupMeshContact,
              i: number,
            ): HumanHoldMesh.IContact => {
              const path: string = `contacts[${i}]`;
              const a: HumanHoldMesh.IJoint = meshGroupJoint(
                edge.a,
                `${path}.a`,
                index,
                keys,
              );
              const b: HumanHoldMesh.IJoint = meshGroupJoint(
                edge.b,
                `${path}.b`,
                index,
                keys,
              );
              if (a.role === b.role)
                throw new AutoMovieMotionHumanRefusal({
                  kind: "parameter",
                  axis: path,
                  value: edge.a.role,
                  reason: "the contact joins a role to itself",
                  fix: "join joints from two different roles",
                });
              return {
                a,
                b,
                ...(edge.offset === undefined ? {} : { offset: edge.offset }),
              };
            },
          )
        : props.contacts.map(
            (
              edge: IAutoMovieMotionHumanMeeting.IMeshContact,
              i: number,
            ): HumanHoldMesh.IContact => {
              joint(keys[0]!, edge.a, `contacts[${i}].a`, props.roles[0]);
              joint(keys[1]!, edge.b, `contacts[${i}].b`, props.roles[1]);
              return {
                a: { role: 0, bone: edge.a },
                b: { role: 1, bone: edge.b },
              };
            },
          );
    const anchors: readonly HumanHoldMesh.IAnchor[] | undefined =
      "type" in props && props.anchors !== undefined
        ? meshGroupAnchors(props.anchors, index, keys)
        : undefined;
    const adapted: readonly IAutoMovieMotionHumanMeeting.IMeshRole[] =
      HumanHoldMesh.prepareAdapt(bodies, contacts, anchors)(keys);
    const placed: (
      local: IAutoMovieMotionHumanMeeting.IMeshRole,
    ) => IAutoMovieMotionHumanMeeting.IMeshRole = preparePlaced(
      props.meeting.frame,
    );
    return {
      roles: Object.fromEntries(
        roles.map(
          (
            role: string,
            i: number,
          ): [string, IAutoMovieMotionHumanMeeting.IMeshRole] => [
            role,
            placed(adapted[i]!),
          ],
        ),
      ),
    };
  }
}

/*
 * A hand contact of a meeting kind's entry.
 */
function hand(
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
  height: IAutoMovieMotionHumanTargetGrid.Height,
  facing: IAutoMovieMotionHumanMeeting.KindFacing,
): IAutoMovieMotionHumanMeetingKindHand {
  return { type: "hand", surface, shape, height, facing };
}

/*
 * A held contact's dwell, seconds for a novice and for an elite.
 */
function hold(
  key: string,
  novice: number,
  elite: number,
  source: IAutoMovieMotionHumanDefault.ISource,
): IAutoMovieMotionHumanMeeting.IKindDwell {
  return { type: "hold", seconds: dwell(key, novice, elite, source) };
}

/*
 * A rebounding contact's dwell, seconds for a novice and for an elite.
 */
function rebound(
  key: string,
  novice: number,
  elite: number,
  source: IAutoMovieMotionHumanDefault.ISource,
): IAutoMovieMotionHumanMeeting.IKindDwell {
  return { type: "rebound", seconds: dwell(key, novice, elite, source) };
}

/*
 * A dwell's range on the timing axis, with no scatter, so every role reads
 * it the same at a skill and the meeting stays one record.
 */
function dwell(
  key: string,
  novice: number,
  elite: number,
  source: IAutoMovieMotionHumanDefault.ISource,
): IAutoMovieMotionHumanVariation.IRange {
  return { key, novice, elite, unit: "s", source, axis: "timing" };
}

/*
 * A role's key pose, refused when the pose has none.
 */
function key(
  props: Pick<IAutoMovieMotionHumanMeeting.IMesh, "pose">,
  role: string,
): IAutoMovieMotionHumanMeeting.IMeshKey {
  const found: IAutoMovieMotionHumanMeeting.IMeshKey | undefined =
    Object.hasOwn(props.pose, role) ? props.pose[role] : undefined;
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `pose.${role}`,
      value: Object.keys(props.pose),
      feasible: { kind: "alternatives", values: Object.keys(props.pose) },
      reason: `the key pose has no body for the role "${role}"`,
      fix: "give the key pose one body for each role",
    });
  return found;
}

/** The performer in a role's place, refused when the meeting lacks it. */
function meshSubject(
  meeting: IAutoMovieMotionMeeting,
  role: string,
  i: number,
): string {
  const present:
    | Pick<IAutoMovieMotionMeetingRole, "name" | "subject">
    | undefined = meeting.roles.find(
    (r: Pick<IAutoMovieMotionMeetingRole, "name" | "subject">): boolean =>
      r.name === role,
  );
  if (present === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: `roles[${i}]`,
      value: role,
      feasible: {
        kind: "alternatives",
        values: meeting.roles.map(
          (r: Pick<IAutoMovieMotionMeetingRole, "name" | "subject">): string =>
            r.name,
        ),
      },
      reason: `the meeting "${meeting.kind}" has no performer in the role "${role}"`,
      fix: "place a performer in every role the key pose adapts",
    });
  return present.subject;
}

/** Locate one declared group endpoint in the mesh cast. */
function meshGroupJoint(
  endpoint: IAutoMovieMotionHumanMeeting.IGroupMeshJoint,
  axis: string,
  index: ReadonlyMap<string, number>,
  keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
): HumanHoldMesh.IJoint {
  const role: number | undefined = index.get(endpoint.role);
  if (role === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.role`,
      value: endpoint.role,
      feasible: { kind: "alternatives", values: [...index.keys()] },
      reason: "the contact names a role outside the key pose's cast",
      fix: "name a role that the key pose adapts",
    });
  joint(keys[role]!, endpoint.bone, `${axis}.bone`, endpoint.role);
  return { role, bone: endpoint.bone };
}

/** Bind each fixed joint once in the same role order as the mesh contacts. */
function meshGroupAnchors(
  anchors: readonly IAutoMovieMotionHumanMeeting.IGroupMeshAnchor[],
  index: ReadonlyMap<string, number>,
  keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
): readonly HumanHoldMesh.IAnchor[] {
  const seen: Map<number, Set<AutoMovieHumanoidBone>> = new Map();
  return anchors.map(
    (
      anchor: IAutoMovieMotionHumanMeeting.IGroupMeshAnchor,
      i: number,
    ): HumanHoldMesh.IAnchor => {
      const axis: string = `anchors[${i}]`;
      const joint: HumanHoldMesh.IJoint = meshGroupJoint(
        anchor,
        axis,
        index,
        keys,
      );
      let bones: Set<AutoMovieHumanoidBone> | undefined = seen.get(joint.role);
      if (bones === undefined) {
        bones = new Set();
        seen.set(joint.role, bones);
      }
      if (bones.has(joint.bone))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value: anchor.bone,
          reason: "this role's joint already has an anchor",
          fix: "give that joint one fixed point",
        });
      bones.add(joint.bone);
      return { ...joint, point: anchor.point };
    },
  );
}

/*
 * Refuse a contact on a joint its role's key pose lacks.
 */
function joint(
  key: IAutoMovieMotionHumanMeeting.IMeshKey,
  bone: AutoMovieHumanoidBone,
  axis: string,
  role: string,
): void {
  if (key.bones[AutoMovieEngineBoneIndex[bone]] === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: bone,
      feasible: { kind: "alternatives", values: key.bones.flatMap(
          (each: IAutoMovieResolvedBone | undefined): string[] =>
            each === undefined ? [] : [each.bone],
        ) },
      reason: `the key pose of the role "${role}" has no joint ${bone}`,
      fix: "name a joint the role's key pose resolves",
    });
}

/*
 * A role's adapted pose, from the meeting's frame into world metres: points
 * through the frame, the shift turned by its heading alone.
 */
function preparePlaced(
  frame: IAutoMovieMotionHumanFrame,
): (
  local: IAutoMovieMotionHumanMeeting.IMeshRole,
) => IAutoMovieMotionHumanMeeting.IMeshRole {
  const turned: IAutoMovieMotionHumanFrame = {
    origin: { x: 0, y: 0, z: 0 },
    yaw: frame.yaw,
  };
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint(frame);
  const shift: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint(turned);
  return (
    local: IAutoMovieMotionHumanMeeting.IMeshRole,
  ): IAutoMovieMotionHumanMeeting.IMeshRole => {
    const joints: readonly (IAutoMovieVector3 | undefined)[] =
      local.joints.map(
        (point: IAutoMovieVector3 | undefined): IAutoMovieVector3 | undefined =>
          point === undefined ? undefined : place(point),
      );
    const limbs: IAutoMovieMotionHumanPosture.LimbGoals = {};
    for (const [limb, goal] of Object.entries(local.limbs) as [
      AutoMovieHumanLimb,
      IAutoMovieHumanLimbGoal,
    ][])
      limbs[limb] = {
        point: place(goal.point),
        bend: place(goal.bend),
      };
    return {
      joints,
      shift: shift(local.shift),
      limbs,
    };
  };
}

/*
 * The shortest rotation carrying +Y onto a unit normal; a normal pointing
 * straight down turns about +X.
 */
function prepareArc(): (normal: IAutoMovieVector3) => IAutoMovieQuaternion {
  const flip: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 1, y: 0, z: 0 },
  )(180);
  return (normal: IAutoMovieVector3): IAutoMovieQuaternion => {
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      { x: 0, y: 1, z: 0 },
      n,
    );
    const sine: number = AutoMovieEngineVector3.length(axis);
    if (sine === 0) return n.y > 0 ? { x: 0, y: 0, z: 0, w: 1 } : flip;
    return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
      (Math.atan2(sine, n.y) * 180) / Math.PI,
    );
  };
}

/** The fitted palm's contact frame, with its fingers along local +Z. */
function claspRotation(
  normal: IAutoMovieVector3,
  side: IAutoMovieMotionHumanMeeting.IShareRole["side"],
  turn: number,
): IAutoMovieQuaternion {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle(normal)(turn),
    humanMeetingClaspForward(normal, side),
  );
  return AutoMovieEngineMath.quaternionFromBasis(
    AutoMovieEngineVector3.cross(normal, forward),
    normal,
    forward,
  );
}
