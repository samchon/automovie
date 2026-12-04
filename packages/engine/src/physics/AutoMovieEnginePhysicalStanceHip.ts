import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";
import { AutoMovieEnginePhysicalRotationVector } from "./AutoMovieEnginePhysicalRotationVector";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";

/**
 * The stance's hip strategy (`AutoMovieEnginePhysicalStanceBalance`): the
 * trunk's inertia, the hips' room and reach, and the strategy past the
 * support's edge.
 */
export namespace AutoMovieEnginePhysicalStanceHip {
  /**
   * Prepare a body, which reads from its native segments and its centre of mass
   * its composite moment of inertia about horizontal axes through that centre,
   * kg m^2: the mean over the two horizontal axes of sum I_i + m_i d_i^2, each
   * segment's principal moments turned into the world (parallel-axis theorem).
   */
  export function prepareInertia(
    profile: Pick<IAutoMoviePhysicalProfile, "segments">,
  ): (
    segments: readonly AutoMovieEngineXpbdBody[],
    center: IAutoMovieVector3,
  ) => number {
    const axes: readonly IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    return (
      segments: readonly AutoMovieEngineXpbdBody[],
      center: IAutoMovieVector3,
    ): number => {
      const parts: (ITrunkMoment & { squared: number })[] = [];
      for (const [index, segment] of profile.segments.entries()) {
        const rigid: AutoMovieEngineXpbdBody | undefined = segments[index];
        if (!rigid) continue;
        const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            rigid.rotation(),
            segment.inertiaRotation,
          ),
        );
        const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          rigid.worldCom(),
          center,
        );
        parts.push({
          segment,
          turned,
          arm,
          squared: AutoMovieEngineVector3.dot(arm, arm),
        });
      }
      let total: number = 0;
      for (const axis of axes)
        for (const { segment, turned, arm, squared } of parts) {
          const local: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(turned, axis);
          const along: number = AutoMovieEngineVector3.dot(arm, axis);
          total +=
            segment.inertia.x * local.x * local.x +
            segment.inertia.y * local.y * local.y +
            segment.inertia.z * local.z * local.z +
            segment.mass * (squared - along * along);
        }
      return total / 2;
    };
  }

  /**
   * The trunk excursion a hip strategy may spend, radians: half the 0.5 rad hip
   * strategy range (Stephens 2011, Table 4.1), since the recovery tests count
   * 0.5 rad as tipped (stated).
   */
  export const HIP_RANGE: number = 0.25;

  /**
   * Prepare a body's hip strategy, which a stance has toward a horizontal
   * direction: the trunk,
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
   * @param prepared The profile, every support limb and the limbs a stance is
   *   named from.
   * @returns From the segments, the stance limbs' places and the trunk's
   *   intended world rotation, the reader of the outward direction: the torque,
   *   N m; the inertia, kg m^2; the angle left, radians; the rate, radians per
   *   second; or undefined without a hip strategy.
   */
  export function prepareHip(
    prepared: IPrepareHipInput,
  ): (
    input: IHipInput,
  ) => (direction: IAutoMovieVector3) => IHipResult | undefined {
    const maximumSpread: number =
      AutoMovieEnginePhysicalStanceBalance.LIFT / HIP_RANGE;
    const hips: readonly StanceHip[] = prepared.stance.map(
      (limb: IAutoMovieFootfallPattern.ILimb): StanceHip =>
        prepareStanceHip(prepared.profile, limb),
    );
    const legs: string[] = prepared.limbs.flatMap(
      (limb: IAutoMovieFootfallPattern.ILimb): string[] => [
        ...limb.chain,
        ...(limb.contacts ?? []),
      ],
    );
    const trunk: readonly ITrunkPart[] = prepared.profile.segments.flatMap(
      (segment: IAutoMoviePhysicalSegment, index: number): ITrunkPart[] =>
        legs.includes(segment.bone)
          ? []
          : [
              {
                index,
                segment,
                root: !prepared.profile.joints.some(
                  (joint) => joint.child === segment.bone,
                ),
              },
            ],
    );
    return (
      input: IHipInput,
    ): ((direction: IAutoMovieVector3) => IHipResult | undefined) => {
      const stance: IStanceHip[] = [];
      for (const limb of input.stance) {
        const held: IStanceHip | undefined = hips[limb]!(input.segments);
        if (!held) return (): undefined => undefined;
        stance.push(held);
      }
      const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        stance.reduce(
          (sum: IAutoMovieVector3, h: IStanceHip): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(sum, h.pivot),
          { x: 0, y: 0, z: 0 },
        ),
        1 / stance.length,
      );
      const parts: ITrunkMoment[] = [];
      let root: Pick<AutoMovieEngineXpbdBody, "rotation" | "angvel"> | undefined;
      for (const part of trunk) {
        const rigid:
          | Pick<AutoMovieEngineXpbdBody, "rotation" | "worldCom" | "angvel">
          | undefined = input.segments[part.index];
        if (!rigid) continue;
        if (part.root) root = rigid;
        parts.push({
          segment: part.segment,
          turned: AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              rigid.rotation(),
              part.segment.inertiaRotation,
            ),
          ),
          arm: AutoMovieEngineVector3.subtract(rigid.worldCom(), mean),
        });
      }
      const turning: ITrunkTurning | undefined = root && {
        lean: AutoMovieEnginePhysicalRotationVector.log(
          AutoMovieEngineQuaternion.multiply(
            root.rotation(),
            AutoMovieEngineQuaternion.inverse(input.intended),
          ),
        ),
        rate: root.angvel(),
      };
      return (direction: IAutoMovieVector3): IHipResult | undefined => {
        const size: number = Math.hypot(direction.x, direction.z);
        if (size <= 0 || stance.length === 0) return undefined;
        const n: IAutoMovieVector3 = {
          x: direction.x / size,
          y: 0,
          z: direction.z / size,
        };
        const axis: IAutoMovieVector3 = { x: n.z, y: 0, z: -n.x };
        const along: number[] = stance.map((h: IStanceHip): number =>
          AutoMovieEngineVector3.dot(h.pivot, n),
        );
        if (Math.max(...along) - Math.min(...along) > maximumSpread)
          return undefined;
        const torque: number = stance.reduce(
          (sum: number, h: IStanceHip): number =>
            sum +
            h.axes.reduce(
              (total: number, entry: IStanceHipAxis): number =>
                total +
                entry.held *
                  Math.abs(AutoMovieEngineVector3.dot(entry.axis, axis)),
              0,
            ),
          0,
        );
        let inertia: number = 0;
        for (const { segment, turned, arm } of parts) {
          const local: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(turned, axis);
          const on: number = AutoMovieEngineVector3.dot(arm, axis);
          inertia +=
            segment.inertia.x * local.x * local.x +
            segment.inertia.y * local.y * local.y +
            segment.inertia.z * local.z * local.z +
            segment.mass * (AutoMovieEngineVector3.dot(arm, arm) - on * on);
        }
        if (!turning || torque <= 0 || inertia <= 0) return undefined;
        return {
          torque,
          inertia,
          angle: HIP_RANGE - AutoMovieEngineVector3.dot(turning.lean, axis),
          rate: AutoMovieEngineVector3.dot(turning.rate, axis),
        };
      };
    };
  }

  /**
   * Prepare a body's hips, which read the moment a stance's can still deliver
   * about a horizontal axis, N m: each stance limb's first joint, its axes counted by their alignment with
   * the axis, each with its cap on the side its foot's force already turns it
   * less the torque that force takes, sum (tau_dir - |tau_support|) |e_i . a|,
   * tau_support = J^T f (`AutoMovieEnginePhysicalLegCapacity`), since the
   * joint's limit holds on its whole torque (Herzog et al. 2016, Section 2.1).
   * The ground's moment about the body reaches the trunk through these joints,
   * so the pivot lies at most this over the vertical force from the centre of
   * pressure.
   *
   * @param prepared The profile and the limbs a stance is named from.
   * @returns From the segments and each stance limb's place with the point and
   *   normal force its foot carries, world metres and newtons, the reader of
   *   the axis, world, unit length: the moment, N m; zero without a stance hip.
   */
  export function prepareHipRoom(
    prepared: IPrepareHipRoomInput,
  ): (input: IHipRoomInput) => (axis: IAutoMovieVector3) => number {
    const hips: readonly StanceHip[] = prepared.stance.map(
      (limb: IAutoMovieFootfallPattern.ILimb): StanceHip =>
        prepareStanceHip(prepared.profile, limb),
    );
    return (input: IHipRoomInput): ((axis: IAutoMovieVector3) => number) => {
      const feet: readonly (readonly IStanceHipRoom[])[] = input.stance.map(
        (foot: IHipRoomInputStanceItem): IStanceHipRoom[] => {
          const hip: IStanceHip | undefined = hips[foot.limb]!(input.segments);
          if (!hip) return [];
          const moment: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(foot.point, hip.pivot),
            { x: 0, y: 1, z: 0 },
          );
          return hip.axes.map((entry: IStanceHipAxis): IStanceHipRoom => {
            const taken: number =
              -foot.force * AutoMovieEngineVector3.dot(entry.axis, moment);
            return {
              axis: entry.axis,
              room: Math.max(
                0,
                (taken > 0 ? entry.maximum : entry.reverse) - Math.abs(taken),
              ),
            };
          });
        },
      );
      return (axis: IAutoMovieVector3): number =>
        feet.reduce(
          (sum: number, foot: readonly IStanceHipRoom[]): number =>
            sum +
            foot.reduce(
              (total: number, entry: IStanceHipRoom): number =>
                total +
                entry.room *
                  Math.abs(AutoMovieEngineVector3.dot(entry.axis, axis)),
              0,
            ),
          0,
        );
    };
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
   * Prepare a margin, which reads whether the capture point has gone past what
   * the stance holds without a step: past the support by more than the margin and the hip strategy's reach
   * toward it, and not shrinking (Koolen et al., Corollary 3). Whether it
   * shrinks is measured, its distance past the support against the previous
   * step's: a capture point that stalls outside, its pivot held off the
   * support's edge while the spin decays, is not coming back however the
   * spin-free part lies. Without a previous distance it is predicted, the
   * capture point without the body's spin at or past the support's nearest
   * point along the excess, since xi_eff' = omega (xi - p) with p at that point
   * (derived).
   *
   * @param margin How far past the support the capture point may lie, metres.
   * @returns From the support, the capture point with spin and the spin's shift,
   *   world metres, the hip strategy's reach along an outward direction, metres,
   *   and the capture point's distance past the support at the previous
   *   controller step, metres, if it was measured, whether a step is due.
   */
  export function prepareExceeds(
    margin: number,
  ): (input: IExceedsInput) => boolean {
    return (input: IExceedsInput): boolean => {
      const edge: IAutoMovieVector3 =
      AutoMovieEnginePhysicalBalance.prepareNearest(input.support)(
        input.capture,
      );
      const gap: number = Math.hypot(
        input.capture.x - edge.x,
        input.capture.z - edge.z,
      );
      if (gap <= margin) return false;
      const n: IAutoMovieVector3 = {
        x: (input.capture.x - edge.x) / gap,
        y: 0,
        z: (input.capture.z - edge.z) / gap,
      };
      if (gap <= margin + input.reach(n)) return false;
      if (input.previous !== undefined) return gap >= input.previous;
      return (
      (input.capture.x - input.spin.x - edge.x) * n.x +
        (input.capture.z - input.spin.z - edge.z) * n.z >=
      0
    );
    };
  }

  /** The `prepared` argument of `prepareHip`. */
  export interface IPrepareHipInput extends IPrepareHipRoomInput {
    /** Every support limb of the body's pattern; the rest is the trunk. */
    limbs: readonly IAutoMovieFootfallPattern.ILimb[];
  }

  /** The `prepared` argument of `prepareHipRoom`. */
  export interface IPrepareHipRoomInput {
    /** The body's physical profile: its joints and segments. */
    profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">;

    /** The limbs a stance is named from, whose first joints are the hips. */
    stance: readonly IAutoMovieFootfallPattern.ILimb[];
  }

  /** The `input` argument of a prepared hip strategy. */
  export interface IHipInput {
    /** Each segment's rigid body, by bone. */
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation" | "worldCom" | "angvel"
    >[];

    /** The stance limbs' places in the prepared ones. */
    stance: readonly number[];

    /** The trunk's intended world rotation, which its lean is measured from. */
    intended: IAutoMovieQuaternion;
  }

  /** The result of a prepared hip strategy. */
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

  /** The `input` argument of a prepared hip room. */
  export interface IHipRoomInput {
    /** Each segment's rigid body, by bone. */
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[];

    /** Each stance limb with the point and normal force its foot carries. */
    stance: readonly IHipRoomInputStanceItem[];
  }

  /** One element of `stance` of `IHipRoomInput`. */
  export interface IHipRoomInputStanceItem {
    /** The stance limb's place in the prepared ones. */
    limb: number;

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

  /** The `input` argument of a prepared `prepareExceeds`. */
  export interface IExceedsInput {
    /** The support's outline, world metres; only x and z are read. */
    support: readonly IAutoMovieVector3[];

    /** The hip strategy's reach along an outward horizontal direction, metres. */
    reach: (direction: IAutoMovieVector3) => number;

    /** The capture point including the body's spin, world metres. */
    capture: IAutoMovieVector3;

    /** The shift the body's spin adds to the capture point, world metres. */
    spin: IAutoMovieVector3;

    /**
     * The capture point's distance past the support at the previous controller
     * step, metres, if it was measured.
     */
    previous?: number;
  }
}

/*
 * Prepare a stance limb's hip, which reads from the native segments its first
 * joint's centre, world metres, and its axes with their caps: the moment they
 * hold about a horizontal axis a, N m, is sum min(tau+, tau-) |e_i . a|, or,
 * for a foot carrying a force, each axis's cap on the side it already turns
 * less the torque that force takes, tau_i = -f e_i . ((p - o) x n) (tau = J^T
 * f, as `AutoMovieEnginePhysicalLegCapacity` reads it), the room left.
 * Undefined without the joint or its parent.
 */
function prepareStanceHip(
  profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">,
  limb: IAutoMovieFootfallPattern.ILimb,
): StanceHip {
  const joint: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
    (candidate: IAutoMoviePhysicalJoint): boolean =>
      candidate.child === limb.chain[0],
  );
  if (!joint) return (): undefined => undefined;
  const index: number = physicalSegmentIndex(profile, joint.parent);
  const axes: readonly IStanceHipAxis[] = joint.axes.map(
    (entry: IAutoMoviePhysicalJointAxis): IStanceHipAxis => {
      const reverse: number = entry.reverseTorque ?? entry.maximumTorque;
      return {
        axis: {
          x: entry.axis === "x" ? 1 : 0,
          y: entry.axis === "y" ? 1 : 0,
          z: entry.axis === "z" ? 1 : 0,
        },
        maximum: entry.maximumTorque,
        reverse,
        held: Math.min(entry.maximumTorque, reverse),
      };
    },
  );
  return (
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[],
  ): IStanceHip | undefined => {
    const parent:
      | Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
      | undefined = segments[index];
    if (!parent) return undefined;
    const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      parent.rotation(),
      joint.parentFrame.rotation,
    );
    return {
      pivot: AutoMovieEngineVector3.add(
        parent.translation(),
        AutoMovieEngineQuaternion.rotateVector(
          parent.rotation(),
          joint.parentFrame.position,
        ),
      ),
      axes: axes.map(
        (entry: IStanceHipAxis): IStanceHipAxis => ({
          ...entry,
          axis: AutoMovieEngineQuaternion.rotateVector(frame, entry.axis),
        }),
      ),
    };
  };
}

/*
 * A prepared stance limb's hip.
 */
type StanceHip = (
  segments: readonly Pick<
    AutoMovieEngineXpbdBody,
    "translation" | "rotation"
  >[],
) => IStanceHip | undefined;

/*
 * A stance limb's hip at one moment: its centre, world metres, and its axes.
 */
interface IStanceHip {
  pivot: IAutoMovieVector3;
  axes: readonly IStanceHipAxis[];
}

/*
 * One axis of a hip, in its frame or the world, and its caps, N m: the forward
 * one, the reverse one and the less of them.
 */
interface IStanceHipAxis {
  axis: IAutoMovieVector3;
  maximum: number;
  reverse: number;
  held: number;
}

/*
 * One axis of a hip, world, and the room its foot's force leaves it, N m.
 */
interface IStanceHipRoom {
  axis: IAutoMovieVector3;
  room: number;
}

/*
 * One trunk segment, its place in the profile and whether no joint carries it.
 */
interface ITrunkPart {
  index: number;
  segment: IAutoMoviePhysicalSegment;
  root: boolean;
}

/*
 * One trunk segment at one moment: the world's turn into its principal axes and
 * its centre of mass from the hips' mean, world metres.
 */
interface ITrunkMoment {
  segment: IAutoMoviePhysicalSegment;
  turned: IAutoMovieQuaternion;
  arm: IAutoMovieVector3;
}

/*
 * The trunk's lean from its intended attitude, a rotation vector, and its
 * angular velocity.
 */
interface ITrunkTurning {
  lean: IAutoMovieVector3;
  rate: IAutoMovieVector3;
}
