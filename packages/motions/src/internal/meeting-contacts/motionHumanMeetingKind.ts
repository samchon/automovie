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
import { fitHumanMeetingClasp } from "../collider-placement/fitHumanMeetingClasp";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_TARGET_DEFAULTS } from "../reference-frames/HUMAN_TARGET_DEFAULTS";
import { prepareHumanTargetGridHeight } from "../target-grid/prepareHumanTargetGridHeight";

/**
 * The meeting a kind's entry (`AutoMovieMotionHumanMeeting.KINDS`) declares,
 * as the kind the performance's meeting resolves (`motionMeeting`).
 *
 * The place rule is the same for every entry. A hand role pivots its contact
 * about its acting shoulder within an estimated reach to the palm's middle
 * (upper arm, forearm and half the hand), less the entry's contact motion
 * amplitude. A site role pivots about its hips at the site's rest distance
 * from them, as a bow brings the lips down to a hand. The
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
  const declared: readonly IDeclared[] = entry.roles.map(
    (role: IAutoMovieMotionHumanMeeting.IKindRole): IDeclared =>
      prepareDeclared(role, sideOf(role.name)),
  );

  function sideOf(name: string): AutoMovieHumanSide {
    return props.roles.find((role) => role.name === name)?.side ?? "right";
  }

  // Where the contact lies, refused beyond a role's reach. A site role is
  // put first, so `a` pivots on its sphere when either does.
  function place(first: IMet, second: IMet): IAutoMovieVector3 {
    const flipped: boolean = second.declared.site;
    const a: IMet = flipped ? second : first;
    const b: IMet = flipped ? first : second;
    if (b.declared.site)
      throw new Error(`the ${props.kind} entry declares no hand contact`);
    const ha: number | null = a.declared.band(a.role);
    const hb: number = b.declared.band(b.role)!;
    const h: number = ha === null ? hb : (ha + hb) / 2;
    const pa: IPivot = a.declared.pivot(a.role);
    const pb: IPivot = b.declared.pivot(b.role);
    const gap: IAutoMovieVector3 = {
      x: pb.point.x - pa.point.x,
      y: 0,
      z: pb.point.z - pa.point.z,
    };
    const L: number = AutoMovieEngineVector3.length(gap);
    const dya: number = h - pa.point.y;
    const dyb: number = h - pb.point.y;
    const bent: boolean = ha === null;
    const reserve: number = entry.amplitude ?? 0;
    const reachA: number = bent ? pa.radius : pa.radius - reserve;
    const reachB: number = pb.radius - reserve;
    const ea: number = edge(reachA, dya);
    const eb: number = edge(reachB, dyb);
    const maximum: number =
      Math.abs(dya) > reachA || Math.abs(dyb) > reachB ? 0 : ea + eb;
    let along: number;
    if (bent) {
      // The site's hips bend it to the band at its sphere's floor radius.
      if (Math.abs(dya) > reachA || ea > L)
        refuse(props.kind, a.role, L, ea, maximum);
      along = ea;
    } else if (L < 1e-9) along = 0;
    else {
      // The equal share of both reaches along the floor gap.
      const ra2: number = reachA * reachA;
      const rb2: number = reachB * reachB;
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
      if (Math.hypot(along, dya) > reachA + 1e-12)
        refuse(props.kind, a.role, L, 0, maximum);
    }
    if (Math.hypot(L - along, dyb) > reachB + 1e-12)
      refuse(props.kind, b.role, L, bent ? ea : 0, maximum);
    const unit: number = L < 1e-9 ? 0 : along / L;
    return {
      x: pa.point.x + gap.x * unit,
      y: h,
      z: pa.point.z + gap.z * unit,
    };
  }

  // A role with what the kind declares of it.
  function met(role: IAutoMovieMotionMeetingRole): IMet {
    return {
      role,
      declared: declared.find(
        ({ name }: IDeclared): boolean => name === role.name,
      )!,
    };
  }
  const heightOf: ReturnType<typeof prepareHumanTargetGridHeight> =
    prepareHumanTargetGridHeight(context.body);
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
                height: heightOf(role.contact.height),
              }
            : HUMAN_TARGET_DEFAULTS.ahead,
        ],
      ),
    );
  return {
    name: `${props.kind}:${props.roles
      .map(
        (role: IAutoMovieMotionHumanMeeting.IShareRole): string =>
          `${role.name}=${role.side}`,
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
      const first: IMet = met(roles[0]!);
      const second: IMet = met(roles[1]!);
      if (props.kind === "backToBack") {
        const a: IAutoMovieVector3 = first.declared.rest(first.role);
        const b: IAutoMovieVector3 = second.declared.rest(second.role);
        const x: number = (a.x + b.x) / 2;
        const z: number = (a.z + b.z) / 2;
        return {
          [first.role.name]: {
            point: { x, y: a.y, z },
            normal: normal(first, second),
          },
          [second.role.name]: {
            point: { x, y: b.y, z },
            normal: normal(second, first),
          },
        };
      }
      const point: IAutoMovieVector3 = place(first, second);
      const a: IAutoMovieMotionMeetingKind.ISurface = {
        point,
        normal: normal(first, second),
      };
      const b: IAutoMovieMotionMeetingKind.ISurface = {
        point,
        normal: normal(second, first),
      };
      if (props.kind === "handshake") {
        const sideA: AutoMovieHumanSide = sideOf(first.role.name);
        const sideB: AutoMovieHumanSide = sideOf(second.role.name);
        if (sideA !== sideB)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "roles",
            value: [sideA, sideB],
            reason: "a handshake with medial palms requires both performers to offer the same hand side",
            fix: "choose either both left hands or both right hands",
          });
        const turns: Readonly<Record<string, number>> = fitHumanMeetingClasp(
          { role: first.role, side: sideA, surface: a },
          { role: second.role, side: sideB, surface: b },
          entry.amplitude!,
        );
        a.turn = turns[first.role.name]!;
        b.turn = turns[second.role.name]!;
      }
      return {
        [first.role.name]: a,
        [second.role.name]: b,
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
            : AutoMovieEngineVector3.distance(
                met(role).declared.rest(role),
                point,
              ),
        target: entry.timing.width,
        ...(role.skill === undefined ? {} : { skill: role.skill }),
      }).duration;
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

/**
 * A contact's pivot and its reach about it.
 */
interface IPivot {
  /**
   * The pivot, world metres: the acting shoulder, or the hips for a site.
   */
  point: IAutoMovieVector3;

  /**
   * The contact's distance from the pivot at full reach, metres.
   */
  radius: number;
}

/**
 * What the kind declares of one role, as readers of the role where it stands.
 */
interface IDeclared {
  /**
   * The role's name.
   */
  name: string;

  /**
   * Whether its contact is a site of its body.
   */
  site: boolean;

  /**
   * Its contact's pivot.
   */
  pivot: (role: IAutoMovieMotionMeetingRole) => IPivot;

  /**
   * Its hand's band height, world metres; none for a site.
   */
  band: (role: IAutoMovieMotionMeetingRole) => number | null;

  /**
   * Where its contact starts: its hand at rest, or its site.
   */
  rest: (role: IAutoMovieMotionMeetingRole) => IAutoMovieVector3;

  /**
   * Its contact's outward normal, at the floor direction to its partner.
   */
  facing: (forward: IAutoMovieVector3) => IAutoMovieVector3;
}

/**
 * A role and what the kind declares of it.
 */
interface IMet {
  /**
   * The role.
   */
  role: IAutoMovieMotionMeetingRole;

  /**
   * What the kind declares of it.
   */
  declared: IDeclared;
}

/**
 * The readers of one declared role.
 */
function prepareDeclared(
  { name, contact }: IAutoMovieMotionHumanMeeting.IKindRole,
  side: AutoMovieHumanSide,
): IDeclared {
  if (contact.type === "site")
    return {
      name,
      site: true,
      pivot: (role: IAutoMovieMotionMeetingRole): IPivot => {
        const hips: IAutoMovieVector3 =
          role.bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
        return {
          point: hips,
          radius: AutoMovieEngineVector3.distance(hips, site(role, contact)),
        };
      },
      band: (): null => null,
      rest: (role: IAutoMovieMotionMeetingRole): IAutoMovieVector3 =>
        site(role, contact),
      facing: (forward: IAutoMovieVector3): IAutoMovieVector3 => forward,
    };
  const right: boolean = side === "right";
  const shoulder: number = right
    ? AutoMovieEngineBoneIndex.rightUpperArm
    : AutoMovieEngineBoneIndex.leftUpperArm;
  const hand: number = right
    ? AutoMovieEngineBoneIndex.rightHand
    : AutoMovieEngineBoneIndex.leftHand;
  return {
    name,
    site: false,
    pivot: ({ body, bones }: IAutoMovieMotionMeetingRole): IPivot => ({
      point: bones[shoulder]!.worldPosition,
      radius:
        body.measure.upperArm + body.measure.forearm + body.measure.hand / 2,
    }),
    band: ({ body, posture }: IAutoMovieMotionMeetingRole): number =>
      posture.root.y +
      prepareHumanTargetGridHeight(body)(contact.height) *
        body.measure.stature,
    rest: ({ bones }: IAutoMovieMotionMeetingRole): IAutoMovieVector3 =>
      bones[hand]!.worldPosition,
    facing: prepareFacing(contact.facing, right),
  };
}

/**
 * A hand contact's outward normal at the floor direction to its partner.
 */
function prepareFacing(
  facing: Extract<
    IAutoMovieMotionHumanMeeting.IKindContact,
    { type: "hand" }
  >["facing"],
  right: boolean,
): (forward: IAutoMovieVector3) => IAutoMovieVector3 {
  if (facing === "up") return (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 });
  if (facing === "down")
    return (): IAutoMovieVector3 => ({ x: 0, y: -1, z: 0 });
  if (facing === "partner")
    return (forward: IAutoMovieVector3): IAutoMovieVector3 => forward;
  return (forward: IAutoMovieVector3): IAutoMovieVector3 => {
    // The body's left is +X when it faces +Z.
    const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    return right ? left : AutoMovieEngineVector3.scale(left, -1);
  };
}

/**
 * The outward normal of a role's contact, its partner's pivot giving the floor
 * direction it faces.
 */
function normal(own: IMet, partner: IMet): IAutoMovieVector3 {
  const from: IAutoMovieVector3 = own.declared.pivot(own.role).point;
  const other: IAutoMovieVector3 = partner.declared.pivot(partner.role).point;
  const flat: IAutoMovieVector3 = {
    x: other.x - from.x,
    y: 0,
    z: other.z - from.z,
  };
  return own.declared.facing(
    AutoMovieEngineVector3.length(flat) < 1e-9
      ? {
          x: Math.sin((own.role.posture.yaw * Math.PI) / 180),
          y: 0,
          z: Math.cos((own.role.posture.yaw * Math.PI) / 180),
        }
      : AutoMovieEngineVector3.normalize(flat),
  );
}

/**
 * Refuse a contact out of a role's reach.
 */
function refuse(
  kind: string,
  role: IAutoMovieMotionMeetingRole,
  gap: number,
  minimum: number,
  maximum: number,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "roles",
    value: gap,
    feasible: { kind: "range", minimum, maximum, unit: "m" },
    reason: `the ${kind}'s contact lies out of the reach of ${role.subject} in the role "${role.name}" at a floor gap of ${gap.toFixed(3)} m`,
    fix: "stand the performers within the floor gap given",
  });
}

/**
 * The floor distance from a pivot at which a contact `dy` above it lies at the
 * pivot's full reach; none for a band beyond the reach.
 */
function edge(radius: number, dy: number): number {
  return Math.sqrt(Math.max(0, radius * radius - dy * dy));
}

/**
 * A site role's region at rest, world metres.
 */
function site(
  role: IAutoMovieMotionMeetingRole,
  contact: IAutoMovieMotionHumanMeetingKindSite,
): IAutoMovieVector3 {
  const region: IAutoMovieMotionMeetingRole["body"]["surfaces"]["regions"][AutoMovieHumanoidRegion] =
    role.body.surfaces.regions[contact.region];
  return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  )(role.bones[AutoMovieEngineBoneIndex[region.bone]]!);
}
