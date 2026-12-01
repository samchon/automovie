import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineText,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanMeetingKindSite,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { humanTargetGridHeight } from "./humanTargetGridHeight";

/*
 * The meeting a kind's entry (`AutoMovieMotionHumanMeeting.KINDS`) declares,
 * as the kind the performance's meeting resolves (`motionMeeting`).
 *
 * The place rule is the same for every entry. A hand role pivots its contact
 * about its acting shoulder within the arm's reach to the palm's middle (upper
 * arm, forearm and half the hand); a site role pivots about its hips at the
 * site's rest distance from them, as a bow brings the lips down to a hand. The
 * contact lies at the mean of the hand roles' band heights, in the vertical
 * plane through the two pivots. Between two hand roles it lies where both
 * reach the same share of their arms, the root in [0, 1] of the quadratic
 * `Rb^2 (t^2 L^2 + dya^2) = Ra^2 ((1 - t)^2 L^2 + dyb^2)` along the floor gap
 * `L`; with a site role it lies on that role's sphere, at the horizontal
 * distance `sqrt(Rs^2 - dys^2)` from its hips toward the hand role. A contact
 * beyond a hand role's reach, or a band a site cannot be bent to, is refused
 * with `reach`, the feasible floor gap named.
 *
 * Each role's contact faces as its entry declares: toward the partner along
 * the floor, up, down, or across toward the midline (a right hand's palm
 * toward the body's left). A site faces the partner.
 *
 * Each role's approach is an aimed movement from its hand (or its site) at
 * rest onto the contact, Fitts's law at the entry's width read at the role's
 * own skill (`AutoMovieMotionHumanVariation.accuracy`). The roles are ready
 * and meet when the slower arrives, and part after the dwell: a given hold,
 * or the entry's range read at each role's skill, the longest reading kept.
 * Every reading depends on the roles alone, so the meeting is the same
 * whichever role plans it.
 */
export function motionHumanMeetingKind(
  context: IAutoMovieMotionHumanActionContext,
  entry: IAutoMovieMotionHumanMeeting.IKind,
  props: IAutoMovieMotionHumanMeeting.IShare,
): IAutoMovieMotionMeetingKind {
  const sides: ReadonlyMap<string, AutoMovieHumanSide> = new Map(
    props.roles.map(
      (
        role: IAutoMovieMotionHumanMeeting.IShareRole,
      ): [string, AutoMovieHumanSide] => [role.name, role.side],
    ),
  );
  props.roles.forEach(
    (role: IAutoMovieMotionHumanMeeting.IShareRole, i: number): void => {
      if (
        !entry.roles.some(
          (declared: IAutoMovieMotionHumanMeeting.IKindRole): boolean =>
            declared.name === role.name,
        )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `roles[${i}].name`,
          value: role.name,
          feasible: {
            kind: "alternatives",
            values: entry.roles.map(
              (declared: IAutoMovieMotionHumanMeeting.IKindRole): string =>
                declared.name,
            ),
          },
          reason: `a ${props.kind} has no role "${role.name}"`,
          fix: "name one of the kind's roles",
        });
    },
  );
  function declared(name: string): IAutoMovieMotionHumanMeeting.IKindContact {
    return entry.roles.find(
      (role: IAutoMovieMotionHumanMeeting.IKindRole): boolean =>
        role.name === name,
    )!.contact;
  }
  function side(name: string): AutoMovieHumanSide {
    return sides.get(name) ?? "right";
  }
  function pivot(role: IAutoMovieMotionMeetingRole): IPivot {
    const contact: IAutoMovieMotionHumanMeeting.IKindContact = declared(
      role.name,
    );
    if (contact.type === "hand")
      return {
        point:
          role.bones[AutoMovieEngineBoneIndex[`${side(role.name)}UpperArm`]]!
            .worldPosition,
        radius:
          role.body.measure.upperArm +
          role.body.measure.forearm +
          role.body.measure.hand / 2,
      };
    const hips: IAutoMovieVector3 =
      role.bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    return {
      point: hips,
      radius: AutoMovieEngineVector3.distance(hips, site(role, contact)),
    };
  }
  function band(role: IAutoMovieMotionMeetingRole): number | null {
    const contact: IAutoMovieMotionHumanMeeting.IKindContact = declared(
      role.name,
    );
    return contact.type === "hand"
      ? role.posture.root.y +
          humanTargetGridHeight(role.body, contact.height) *
            role.body.measure.stature
      : null;
  }

  // Where the contact lies, refused beyond a role's reach. A site role is
  // put first, so `a` pivots on its sphere when either does.
  function place(
    roles: readonly IAutoMovieMotionMeetingRole[],
  ): IAutoMovieVector3 {
    const first: IAutoMovieMotionMeetingRole = roles[0]!;
    const second: IAutoMovieMotionMeetingRole = roles[1]!;
    const flipped: boolean = declared(second.name).type === "site";
    const a: IAutoMovieMotionMeetingRole = flipped ? second : first;
    const b: IAutoMovieMotionMeetingRole = flipped ? first : second;
    if (declared(b.name).type === "site")
      throw new Error(`the ${props.kind} entry declares no hand contact`);
    const ha: number | null = band(a);
    const hb: number = band(b)!;
    const h: number = ha === null ? hb : (ha + hb) / 2;
    const pa: IPivot = pivot(a);
    const pb: IPivot = pivot(b);
    const gap: IAutoMovieVector3 = {
      x: pb.point.x - pa.point.x,
      y: 0,
      z: pb.point.z - pa.point.z,
    };
    const L: number = AutoMovieEngineVector3.length(gap);
    const dya: number = h - pa.point.y;
    const dyb: number = h - pb.point.y;
    const ea: number = edge(pa, dya);
    const eb: number = edge(pb, dyb);
    const bent: boolean = ha === null;
    function refuse(role: IAutoMovieMotionMeetingRole): never {
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "roles",
        value: L,
        feasible: {
          kind: "range",
          minimum: bent ? ea : 0,
          maximum:
            Math.abs(dya) > pa.radius || Math.abs(dyb) > pb.radius
              ? 0
              : ea + eb,
          unit: "m",
        },
        reason: `the ${props.kind}'s contact lies out of the reach of ${role.subject} in the role "${role.name}" at a floor gap of ${L.toFixed(3)} m`,
        fix: "stand the performers within the floor gap given",
      });
    }
    let along: number;
    if (bent) {
      // The site's hips bend it to the band at its sphere's floor radius.
      if (Math.abs(dya) > pa.radius || ea > L) refuse(a);
      along = ea;
    } else if (L < 1e-9) along = 0;
    else {
      // The equal share of both reaches along the floor gap.
      const ra2: number = pa.radius * pa.radius;
      const rb2: number = pb.radius * pb.radius;
      const L2: number = L * L;
      const qa: number = (rb2 - ra2) * L2;
      const qb: number = 2 * ra2 * L2;
      const qc: number = rb2 * dya * dya - ra2 * (L2 + dyb * dyb);
      let t: number;
      if (Math.abs(qa) <= 1e-12 * qb) t = -qc / qb;
      else {
        const root: number = Math.sqrt(Math.max(0, qb * qb - 4 * qa * qc));
        const plus: number = (-qb + root) / (2 * qa);
        t = plus >= 0 && plus <= 1 ? plus : (-qb - root) / (2 * qa);
      }
      along = Math.min(1, Math.max(0, t)) * L;
      if (Math.hypot(along, dya) > pa.radius + 1e-12) refuse(a);
    }
    if (Math.hypot(L - along, dyb) > pb.radius + 1e-12) refuse(b);
    const unit: number = L < 1e-9 ? 0 : along / L;
    return {
      x: pa.point.x + gap.x * unit,
      y: h,
      z: pa.point.z + gap.z * unit,
    };
  }

  // The outward normal of a role's contact, its partner's pivot giving the
  // floor direction it faces.
  function normal(
    role: IAutoMovieMotionMeetingRole,
    partner: IAutoMovieMotionMeetingRole,
  ): IAutoMovieVector3 {
    const own: IAutoMovieVector3 = pivot(role).point;
    const other: IAutoMovieVector3 = pivot(partner).point;
    const flat: IAutoMovieVector3 = {
      x: other.x - own.x,
      y: 0,
      z: other.z - own.z,
    };
    const forward: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(flat) < 1e-9
        ? {
            x: Math.sin((role.posture.yaw * Math.PI) / 180),
            y: 0,
            z: Math.cos((role.posture.yaw * Math.PI) / 180),
          }
        : AutoMovieEngineVector3.normalize(flat);
    const contact: IAutoMovieMotionHumanMeeting.IKindContact = declared(
      role.name,
    );
    if (contact.type === "site") return forward;
    if (contact.facing === "up") return { x: 0, y: 1, z: 0 };
    if (contact.facing === "down") return { x: 0, y: -1, z: 0 };
    if (contact.facing === "partner") return forward;
    // The body's left is +X when it faces +Z.
    const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    return side(role.name) === "right"
      ? left
      : AutoMovieEngineVector3.scale(left, -1);
  }

  // Where the role's contact starts: its hand at rest, or its site.
  function rest(role: IAutoMovieMotionMeetingRole): IAutoMovieVector3 {
    const contact: IAutoMovieMotionHumanMeeting.IKindContact = declared(
      role.name,
    );
    return contact.type === "site"
      ? site(role, contact)
      : role.bones[AutoMovieEngineBoneIndex[`${side(role.name)}Hand`]]!
          .worldPosition;
  }

  const contacts: Record<string, IAutoMovieMotionHumanTarget.IDefault> =
    Object.fromEntries(
      entry.roles.map(
        (
          role: IAutoMovieMotionHumanMeeting.IKindRole,
        ): [string, IAutoMovieMotionHumanTarget.IDefault] => [
          role.name,
          role.contact.type === "hand"
            ? {
                ...HUMAN_TARGET_DEFAULTS.ahead,
                height: humanTargetGridHeight(
                  context.body,
                  role.contact.height,
                ),
              }
            : HUMAN_TARGET_DEFAULTS.ahead,
        ],
      ),
    );
  return {
    name: `${props.kind}:${[...sides.entries()]
      .map(
        ([name, hand]: [string, AutoMovieHumanSide]): string =>
          `${name}=${hand}`,
      )
      .sort(AutoMovieEngineText.compareCodeUnits)
      .join(",")}${props.hold === undefined ? "" : `:${props.hold}`}`,
    roles: entry.roles.map(
      (role: IAutoMovieMotionHumanMeeting.IKindRole): string => role.name,
    ),
    contacts,
    surfaces: (
      roles: readonly IAutoMovieMotionMeetingRole[],
    ): Record<string, IAutoMovieMotionMeetingKind.ISurface> => {
      const point: IAutoMovieVector3 = place(roles);
      return {
        [roles[0]!.name]: { point, normal: normal(roles[0]!, roles[1]!) },
        [roles[1]!.name]: { point, normal: normal(roles[1]!, roles[0]!) },
      };
    },
    timing: (
      role: IAutoMovieMotionMeetingRole,
      world: Readonly<Record<string, IAutoMovieVector3>>,
    ): IAutoMovieMotionMeetingTiming => {
      const point: IAutoMovieVector3 | undefined = world[role.name];
      const approach: number = AutoMovieMotionHumanVariation.accuracy(context, {
        distance:
          point === undefined
            ? 0
            : AutoMovieEngineVector3.distance(rest(role), point),
        target: entry.timing.width,
        ...(role.skill === undefined ? {} : { skill: role.skill }),
      }).seconds;
      const dwell: number =
        props.hold ??
        AutoMovieMotionHumanVariation.quantity(context, {
          range: entry.timing.dwell.seconds,
          ...(role.skill === undefined ? {} : { skill: role.skill }),
        }).value;
      return { ready: approach, stroke: approach, relax: approach + dwell };
    },
  };
}

/*
 * A contact's pivot and its reach about it.
 */
interface IPivot {
  /*
   * The pivot, world metres: the acting shoulder, or the hips for a site.
   */
  point: IAutoMovieVector3;

  /*
   * The contact's distance from the pivot at full reach, metres.
   */
  radius: number;
}

/*
 * The floor distance from a pivot at which a contact `dy` above it lies at the
 * pivot's full reach; none for a band beyond the reach.
 */
function edge(pivot: IPivot, dy: number): number {
  return Math.sqrt(Math.max(0, pivot.radius * pivot.radius - dy * dy));
}

/*
 * A site role's region at rest, world metres.
 */
function site(
  role: IAutoMovieMotionMeetingRole,
  contact: IAutoMovieMotionHumanMeetingKindSite,
): IAutoMovieVector3 {
  const region: IAutoMovieMotionMeetingRole["body"]["surfaces"]["regions"][AutoMovieHumanoidRegion] =
    role.body.surfaces.regions[contact.region];
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
    region,
    role.bones[AutoMovieEngineBoneIndex[region.bone]]!,
  );
}
