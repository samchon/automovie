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
 * The stance's hip strategy past the support's edge.
 *
 * The trunk's inertia, the hips' room and reach, and the step test.
 */
export namespace AutoMovieEnginePhysicalStanceHip {
  /**
   * Prepare a body's horizontal composite inertia reader, kg m².
   *
   * The mean over both horizontal axes through the centre of mass of
   * `Σ I_i + m_i d_i²`, principal moments turned into the world.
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
   * The trunk excursion a hip strategy may spend, radians.
   *
   * Half of Stephens's 0.5 rad range (2011, Table 4.1), since the recovery
   * tests count 0.5 rad as tipped (stated).
   */
  export const HIP_RANGE: number = 0.25;

  /**
   * Prepare a body's hip strategy toward a horizontal direction.
   *
   * The trunk turns about the stance hips' axis `a = y × n` by their torque
   * (Horak and Nashner 1986; Stephens 2011, 4.2), as a hinge only while each
   * hip's offset `e` keeps `e HIP_RANGE` within `LIFT`. Hips apart along the
   * direction, such as feet side by side against a lateral push or four legs,
   * have none (Winter 1995). Derived.
   *
   * The torque is `Σ min(τ+, τ-) |e_i · a|`, so spin-up and braking both fit;
   * the inertia is the trunk's about the hips' mean. The angle left is
   * `HIP_RANGE` less the trunk's lean that way, the rate its turning rate.
   *
   * @param prepared The profile, every support limb and the limbs a stance is
   *   named from.
   * @returns From the segments, stance places and intended trunk rotation,
   *   the reader of torque, inertia, angle left and rate toward a direction,
   *   or undefined without a hip strategy.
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
   * Prepare the moment the stance hips can still deliver about an axis, N m.
   *
   * `Σ (τ_dir - |τ_support|) |e_i · a|` with `τ_support = Jᵀ f`, since a
   * joint's limit holds on its whole torque (Herzog et al. 2016, 2.1). The
   * ground's moment reaches the trunk through these joints, so it bounds the
   * pivot's offset from the centre of pressure times the vertical force.
   *
   * @param prepared The profile and the limbs a stance is named from.
   * @returns From the segments and each stance foot's place, point and normal
   *   force, the reader of the moment about a unit world axis; zero without a
   *   stance hip.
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
   * How far past the support a hip strategy still captures, metres.
   *
   * A bang-bang `±τ` for `T1 = √(θ I / τ)` each spends `θ` from rest to rest
   * and moves the pivot `τ / (m g)` out and back, so an excess `e0` returns
   * iff `e0 <= (τ / (m g)) (1 - e^(-ω T1))²` (Pratt et al. 2006; derived).
   *
   * @param input The torque, N m; the trunk's inertia, kg m²; the angle left,
   *   radians; the body's mass, kg; gravity, m/s²; and the pendulum's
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
   * Prepare the test of whether the stance needs a step.
   *
   * The capture point is past the support by more than the margin and the
   * hip reach, and not shrinking (Koolen et al., Corollary 3). Shrinking is
   * measured against the previous step's distance, since a stalled point is
   * not returning; without one it is predicted from the spin-free point at
   * or past the support's nearest point (derived).
   *
   * @param margin How far past the support the capture point may lie, metres.
   * @returns From the support, the capture point and spin shift, the hip
   *   reach and any previous distance, metres, whether a step is due.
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

    /** The trunk's inertia about that axis through the hips, kg m². */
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

    /** The hip strategy's reach along an outward direction, metres. */
    reach: (direction: IAutoMovieVector3) => number;

    /** The capture point including the body's spin, world metres. */
    capture: IAutoMovieVector3;

    /** The shift the body's spin adds to the capture point, world metres. */
    spin: IAutoMovieVector3;

    /** The previous step's distance past the support, metres, if measured. */
    previous?: number;
  }
}

/**
 * Prepare a stance limb's hip centre and capped axes from native segments.
 *
 * The moment held about a horizontal axis a, in N m, is
 * sum min(tau+, tau-) |e_i . a|. With a foot force, each axis keeps its cap on
 * the side it already turns, less that force's torque
 * tau_i = -f e_i . ((p - o) x n) (tau = J^T f, as
 * `AutoMovieEnginePhysicalLegCapacity` reads it). Undefined without the joint
 * or its parent.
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

/** A prepared stance limb's hip. */
type StanceHip = (
  segments: readonly Pick<
    AutoMovieEngineXpbdBody,
    "translation" | "rotation"
  >[],
) => IStanceHip | undefined;

/** A stance limb's hip at one moment: its world centre in metres and axes. */
interface IStanceHip {
  pivot: IAutoMovieVector3;
  axes: readonly IStanceHipAxis[];
}

/**
 * One hip axis, in its frame or the world, with its caps in N m.
 *
 * The forward cap, the reverse cap and the lesser of them.
 */
interface IStanceHipAxis {
  axis: IAutoMovieVector3;
  maximum: number;
  reverse: number;
  held: number;
}

/** One world hip axis and the room its foot's force leaves it, in N m. */
interface IStanceHipRoom {
  axis: IAutoMovieVector3;
  room: number;
}

/** One trunk segment, its profile place and whether no joint carries it. */
interface ITrunkPart {
  index: number;
  segment: IAutoMoviePhysicalSegment;
  root: boolean;
}

/**
 * One trunk segment at one moment.
 *
 * The world's turn into its principal axes, and its centre of mass from the
 * hips' mean in world metres.
 */
interface ITrunkMoment {
  segment: IAutoMoviePhysicalSegment;
  turned: IAutoMovieQuaternion;
  arm: IAutoMovieVector3;
}

/** The trunk's lean from its intended attitude and its angular velocity. */
interface ITrunkTurning {
  lean: IAutoMovieVector3;
  rate: IAutoMovieVector3;
}
