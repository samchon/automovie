import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalRotationVector } from "./AutoMovieEnginePhysicalRotationVector";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";
import { physicalSegmentIndex } from "./internal/physicalSegmentIndex";

/**
 * The stance's hip strategy (`AutoMovieEnginePhysicalStanceBalance`): the
 * trunk's inertia, the hips' room and reach, and the strategy past the
 * support's edge.
 */
export namespace AutoMovieEnginePhysicalStanceHip {
  /**
   * The body's composite moment of inertia about horizontal axes through its
   * centre of mass, kg m^2: the mean over the two horizontal axes of sum I_i +
   * m_i d_i^2, each segment's principal moments turned into the world
   * (parallel-axis theorem).
   */
  export function inertia(
    profile: IAutoMoviePhysicalProfile,
    segments: readonly AutoMovieEngineXpbdBody[],
    center: IAutoMovieVector3,
  ): number {
    let total: number = 0;
    for (const axis of [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ])
      for (const [index, segment] of profile.segments.entries()) {
      const rigid: AutoMovieEngineXpbdBody | undefined = segments[index];
        if (!rigid) continue;
        const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              rigid.rotation(),
              segment.inertiaRotation,
            ),
          ),
          axis,
        );
        const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          rigid.worldCom(),
          center,
        );
        const along: number = AutoMovieEngineVector3.dot(arm, axis);
        total +=
          segment.inertia.x * local.x * local.x +
          segment.inertia.y * local.y * local.y +
          segment.inertia.z * local.z * local.z +
          segment.mass * (AutoMovieEngineVector3.dot(arm, arm) - along * along);
      }
    return total / 2;
  }

  /**
   * The trunk excursion a hip strategy may spend, radians: half the 0.5 rad hip
   * strategy range (Stephens 2011, Table 4.1), since the recovery tests count
   * 0.5 rad as tipped (stated).
   */
  export const HIP_RANGE: number = 0.25;

  /**
   * The hip strategy a stance has toward a horizontal direction: the trunk,
   * every segment off the support limbs, turned about the stance hips' axis
   * across the direction, a = y x n, by their joints' torque (Horak and Nashner
   * 1986; Stephens 2011, Section 4.2). A hip off that axis by e rises or sinks
   * by e theta as the trunk turns, so the trunk turns about the hips as a hinge
   * only while e `HIP_RANGE` stays within `LIFT`. A stance whose hips lie apart
   * along the direction, two feet side by side against a lateral push or a
   * four-legged body either way, has none and holds by its centre of pressure
   * alone: in the frontal plane the hips load and unload the legs rather than
   * turn the trunk (Winter 1995). Derived.
   *
   * The torque is the stance hips' bound about the axis, each joint axis
   * counted by its alignment with it, sum min(tau+, tau-) |e_i . a|, so the
   * strategy's spin-up and its braking both fit; the inertia is the trunk's
   * about the axis through the hips' mean (parallel-axis theorem). The angle
   * left is `HIP_RANGE` less the trunk's lean toward the direction from its
   * intended attitude, and the rate is its turning rate that way.
   *
   * @param input The profile, its segments, every support limb, the stance
   *   limbs, the outward direction, and the trunk's intended world rotation.
   * @returns The torque, N m; the inertia, kg m^2; the angle left, radians; the
   *   rate, radians per second; or undefined without a hip strategy.
   */
  export function hip(input: IHipInput): IHipResult | undefined {
    const size: number = Math.hypot(input.direction.x, input.direction.z);
    if (size <= 0 || input.stance.length === 0) return undefined;
    const n: IAutoMovieVector3 = {
      x: input.direction.x / size,
      y: 0,
      z: input.direction.z / size,
    };
    const axis: IAutoMovieVector3 = { x: n.z, y: 0, z: -n.x };
    const hips: IHip[] = [];
    for (const limb of input.stance) {
      const held = stanceHip(input.profile, input.segments, limb, axis);
      if (!held) return undefined;
      hips.push(held);
    }
    const along: number[] = hips.map((h) =>
      AutoMovieEngineVector3.dot(h.pivot, n),
    );
    if (
      Math.max(...along) - Math.min(...along) >
      AutoMovieEnginePhysicalStanceBalance.LIFT / HIP_RANGE
    )
      return undefined;
    const torque: number = hips.reduce((sum, h) => sum + h.torque, 0);
    const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      hips.reduce(
        (sum: IAutoMovieVector3, h): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(sum, h.pivot),
        { x: 0, y: 0, z: 0 },
      ),
      1 / hips.length,
    );
    const legs: string[] = input.limbs.flatMap(
      (limb: IAutoMovieFootfallPattern.ILimb): string[] => [
        ...limb.chain,
        ...(limb.contacts ?? []),
      ],
    );
    let inertia: number = 0;
    let root: Pick<AutoMovieEngineXpbdBody, "rotation" | "angvel"> | undefined;
    for (const [index, segment] of input.profile.segments.entries()) {
      const rigid:
        | Pick<AutoMovieEngineXpbdBody, "rotation" | "worldCom" | "angvel">
        | undefined = input.segments[index];
      if (!rigid || legs.includes(segment.bone)) continue;
      if (!input.profile.joints.some((joint) => joint.child === segment.bone))
        root = rigid;
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            rigid.rotation(),
            segment.inertiaRotation,
          ),
        ),
        axis,
      );
      const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        rigid.worldCom(),
        mean,
      );
      const on: number = AutoMovieEngineVector3.dot(arm, axis);
      inertia +=
        segment.inertia.x * local.x * local.x +
        segment.inertia.y * local.y * local.y +
        segment.inertia.z * local.z * local.z +
        segment.mass * (AutoMovieEngineVector3.dot(arm, arm) - on * on);
    }
    if (!root || torque <= 0 || inertia <= 0) return undefined;
    const lean: number = AutoMovieEngineVector3.dot(
      AutoMovieEnginePhysicalRotationVector.log(
        AutoMovieEngineQuaternion.multiply(
          root.rotation(),
          AutoMovieEngineQuaternion.inverse(input.intended),
        ),
      ),
      axis,
    );
    return {
      torque,
      inertia,
      angle: HIP_RANGE - lean,
      rate: AutoMovieEngineVector3.dot(root.angvel(), axis),
    };
  }

  /**
   * The moment the stance hips can still deliver about a horizontal axis, N m:
   * each stance limb's first joint, its axes counted by their alignment with
   * the axis, each with its cap on the side its foot's force already turns it
   * less the torque that force takes, sum (tau_dir - |tau_support|) |e_i . a|,
   * tau_support = J^T f (`AutoMovieEnginePhysicalLegCapacity`), since the
   * joint's limit holds on its whole torque (Herzog et al. 2016, Section 2.1).
   * The ground's moment about the body reaches the trunk through these joints,
   * so the pivot lies at most this over the vertical force from the centre of
   * pressure.
   *
   * @param input The profile, its segments, each stance limb with the point and
   *   normal force its foot carries, world metres and newtons, and the axis,
   *   world, unit length.
   * @returns The moment, N m; zero without a stance hip.
   */
  export function hipRoom(input: IHipRoomInput): number {
    return input.stance.reduce(
      (sum: number, foot): number =>
        sum +
        (stanceHip(input.profile, input.segments, foot.limb, input.axis, {
          point: foot.point,
          force: foot.force,
        })?.torque ?? 0),
      0,
    );
  }

  /**
   * How far past the support's edge a hip strategy captures the capture point,
   * metres: a bang-bang torque tau for T1 and -tau for T1 spends the angle
   * theta with the trunk at rest at both ends, T1 = sqrt(theta I / tau), and
   * moves the pivot tau / (m g) past the centre of pressure and back, so from
   * xi' = omega (xi - p - tau / (m g)) an excess e0 returns to the edge iff e0
   * <= (tau / (m g)) (1 - e^(-omega T1))^2 (the flywheel model, Pratt et al.
   * 2006; derived).
   *
   * @param input The torque, N m; the trunk's inertia, kg m^2; the angle left,
   *   radians; the body's mass, kg; gravity, m/s^2; and the pendulum's
   *   frequency, per second.
   * @returns The reach, metres; zero without torque, inertia or angle.
   */
  export function hipReach(input: IHipReachInput): number {
    if (input.torque <= 0 || input.inertia <= 0 || input.angle <= 0) return 0;
    const half: number = Math.sqrt(
      (input.angle * input.inertia) / input.torque,
    );
    return (
      (input.torque / (input.mass * input.gravity)) *
      (1 - Math.exp(-input.omega * half)) ** 2
    );
  }

  /**
   * Whether the capture point has gone past what the stance holds without a
   * step: past the support by more than the margin and the hip strategy's reach
   * toward it, and not shrinking (Koolen et al., Corollary 3). Whether it
   * shrinks is measured, its distance past the support against the previous
   * step's: a capture point that stalls outside, its pivot held off the
   * support's edge while the spin decays, is not coming back however the
   * spin-free part lies. Without a previous distance it is predicted, the
   * capture point without the body's spin at or past the support's nearest
   * point along the excess, since xi_eff' = omega (xi - p) with p at that point
   * (derived).
   *
   * @param input The support, the capture point with spin and the spin's shift,
   *   world metres; the margin, metres; the hip strategy's reach along an
   *   outward direction, metres; and the capture point's distance past the
   *   support at the previous controller step, metres, if it was measured.
   * @returns Whether a step is due.
   */
  export function exceeds(input: IExceedsInput): boolean {
    const edge: IAutoMovieVector3 = AutoMovieEnginePhysicalBalance.nearest(
      input.support,
      input.capture,
    );
    const gap: number = Math.hypot(
      input.capture.x - edge.x,
      input.capture.z - edge.z,
    );
    if (gap <= input.margin) return false;
    const n: IAutoMovieVector3 = {
      x: (input.capture.x - edge.x) / gap,
      y: 0,
      z: (input.capture.z - edge.z) / gap,
    };
    if (gap <= input.margin + input.reach(n)) return false;
    if (input.previous !== undefined) return gap >= input.previous;
    return (
      (input.capture.x - input.spin.x - edge.x) * n.x +
        (input.capture.z - input.spin.z - edge.z) * n.z >=
      0
    );
  }

  /** The `input` argument of `hip`. */
  export interface IHipInput {
    /** The body's physical profile: its joints and segments. */
    profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">;

    /** Each segment's rigid body, by bone. */
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation" | "worldCom" | "angvel"
    >[];

    /** Every support limb of the body's pattern; the rest is the trunk. */
    limbs: readonly IAutoMovieFootfallPattern.ILimb[];

    /** The stance limbs, whose first joints are the hips. */
    stance: readonly IAutoMovieFootfallPattern.ILimb[];

    /** The outward horizontal direction, world; only x and z are read. */
    direction: IAutoMovieVector3;

    /** The trunk's intended world rotation, which its lean is measured from. */
    intended: IAutoMovieQuaternion;
  }

  /** The result of `hip`. */
  export interface IHipResult {
    /** The stance hips' torque bound about the strategy's axis, N m. */
    torque: number;

    /** The trunk's moment of inertia about that axis through the hips, kg m^2. */
    inertia: number;

    /** The trunk excursion left toward the direction, radians. */
    angle: number;

    /** The trunk's turning rate toward the direction, radians per second. */
    rate: number;
  }

  /** The `input` argument of `hipRoom`. */
  export interface IHipRoomInput {
    /** The body's physical profile: its joints. */
    profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">;

    /** Each segment's rigid body, by bone. */
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[];

    /** Each stance limb with the point and normal force its foot carries. */
    stance: readonly IHipRoomInputStanceItem[];

    /** The horizontal axis the moment is taken about, world, unit length. */
    axis: IAutoMovieVector3;
  }

  interface IHip {
    pivot: IAutoMovieVector3;
    torque: number;
  }

  /** One element of `stance` of the `input` argument of `hipRoom`. */
  export interface IHipRoomInputStanceItem {
    /** The stance limb. */
    limb: IAutoMovieFootfallPattern.ILimb;

    /** The point its foot carries the force at, world metres. */
    point: IAutoMovieVector3;

    /** The normal force its foot carries, newtons. */
    force: number;
  }

  /** The `input` argument of `hipReach`. */
  export interface IHipReachInput {
    /** The hip strategy's torque, N m. */
    torque: number;

    /** The trunk's moment of inertia, kg m^2. */
    inertia: number;

    /** The trunk excursion left, radians. */
    angle: number;

    /** The body's mass, kg. */
    mass: number;

    /** Gravity's magnitude, m/s^2. */
    gravity: number;

    /** The pendulum's frequency, per second. */
    omega: number;
  }

  /** The `input` argument of `exceeds`. */
  export interface IExceedsInput {
    /** The support's outline, world metres; only x and z are read. */
    support: readonly IAutoMovieVector3[];

    /** The capture point including the body's spin, world metres. */
    capture: IAutoMovieVector3;

    /** The shift the body's spin adds to the capture point, world metres. */
    spin: IAutoMovieVector3;

    /** How far past the support the capture point may lie, metres. */
    margin: number;

    /** The hip strategy's reach along an outward horizontal direction, metres. */
    reach: (direction: IAutoMovieVector3) => number;

    /**
     * The capture point's distance past the support at the previous controller
     * step, metres, if it was measured.
     */
    previous?: number;
  }
}

/** A support limb of the balance pattern. */

/*
 * A stance limb's hip: its first joint's centre, world metres, and the moment
 * its axes hold about a horizontal axis, N m: sum min(tau+, tau-) |e_i . a|,
 * or, for a foot carrying a force, each axis's cap on the side it already turns
 * less the torque that force takes, tau_i = -f e_i . ((p - o) x n) (tau = J^T
 * f, as `AutoMovieEnginePhysicalLegCapacity` reads it), the room left. Undefined without the
 * joint or its parent.
 */
function stanceHip(
  profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">,
  segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[],
  limb: IAutoMovieFootfallPattern.ILimb,
  axis: IAutoMovieVector3,
  carried?: IStanceHipCarried,
): IStanceHipResult | undefined {
  const joint = profile.joints.find(
    (candidate): boolean => candidate.child === limb.chain[0],
  );
  const parent:
    | Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
    | undefined = joint ? segments[physicalSegmentIndex(profile, joint.parent)] : undefined;
  if (!joint || !parent) return undefined;
  const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    parent.rotation(),
    joint.parentFrame.rotation,
  );
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    parent.translation(),
    AutoMovieEngineQuaternion.rotateVector(
      parent.rotation(),
      joint.parentFrame.position,
    ),
  );
  const moment: IAutoMovieVector3 | undefined = carried
    ? AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(carried.point, pivot),
        {
          x: 0,
          y: 1,
          z: 0,
        },
      )
    : undefined;
  return {
    pivot,
    torque: joint.axes.reduce((sum: number, entry): number => {
      const e: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame,
        {
          x: entry.axis === "x" ? 1 : 0,
          y: entry.axis === "y" ? 1 : 0,
          z: entry.axis === "z" ? 1 : 0,
        },
      );
      const reverse: number = entry.reverseTorque ?? entry.maximumTorque;
      let room: number = Math.min(entry.maximumTorque, reverse);
      if (carried && moment) {
        const taken: number =
          -carried.force * AutoMovieEngineVector3.dot(e, moment);
        room = Math.max(
          0,
          (taken > 0 ? entry.maximumTorque : reverse) - Math.abs(taken),
        );
      }
      return sum + room * Math.abs(AutoMovieEngineVector3.dot(e, axis));
    }, 0),
  };
}

interface IStanceHipCarried {
  point: IAutoMovieVector3;
  force: number;
}

interface IStanceHipResult {
  pivot: IAutoMovieVector3;
  torque: number;
}
