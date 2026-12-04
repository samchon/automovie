import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { PHYSICAL_BALANCE_CLEARANCE } from "../internal/physical-balance/PHYSICAL_BALANCE_CLEARANCE";
import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";

/**
 * The stance's swing terms (`AutoMovieEnginePhysicalStanceBalance`): the reach
 * of a step, the swinging leg's bound, mass and clearance, the body's momentum
 * and spin, and the swing's force.
 */
export namespace AutoMovieEnginePhysicalStanceSwing {
  /**
   * Prepare a convex polygon's edges, which read how far a point inside it may
   * move along a direction before it reaches the polygon's edge, metres; zero
   * from outside. The polygon is
   * the intersection of its edges' half-planes n . x <= n . a, so the room is
   * the least (n . (a - p)) / (n . d) over the edges the direction heads out
   * of, n . d > 0: a point on an edge keeps its whole room inward and none
   * outward, with no ray-edge crossing for round-off to decide.
   *
   * @param polygon The convex polygon, world metres.
   * @returns From the point, world metres, and the direction, whose length is
   *   ignored, the distance to the edge.
   */
  export function prepareReach(
    polygon: readonly IAutoMovieVector3[],
  ): (from: IAutoMovieVector3, direction: IAutoMovieVector3) => number {
    const mean: IReachMean = {
      x: polygon.reduce((sum, p) => sum + p.x, 0) / polygon.length,
      z: polygon.reduce((sum, p) => sum + p.z, 0) / polygon.length,
    };
    const edges: IReachEdge[] = [];
    for (let i: number = 0; i < polygon.length; i++) {
      const a: IAutoMovieVector3 = polygon[i]!;
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const span: number = Math.hypot(b.x - a.x, b.z - a.z);
      if (span <= 1e-12) continue;

      // The edge's outward unit normal: away from the vertices' mean.
      let nx: number = (b.z - a.z) / span;
      let nz: number = -(b.x - a.x) / span;
      if (nx * (mean.x - a.x) + nz * (mean.z - a.z) > 0) {
        nx = -nx;
        nz = -nz;
      }
      edges.push({ a, nx, nz });
    }
    return (from: IAutoMovieVector3, direction: IAutoMovieVector3): number => {
      const length: number = Math.hypot(direction.x, direction.z);
      if (polygon.length < 3 || length <= 0) return 0;
      const dx: number = direction.x / length;
      const dz: number = direction.z / length;
      let best: number = Infinity;
      for (const { a, nx, nz } of edges) {
        const slack: number = nx * (a.x - from.x) + nz * (a.z - from.z);
        if (slack < -1e-9) return 0;
        const rate: number = nx * dx + nz * dz;
        if (rate > 0) best = Math.min(best, Math.max(0, slack) / rate);
      }
      return best === Infinity ? 0 : best;
    };
  }

  /**
   * The share of the weight a swing's clearance may ask of the stance at its
   * peak (stated).
   */
  export const LIFT_SHARE: number = 0.2;

  /**
   * The swing's peak acceleration, m/s^2: the hip's declared torque at the
   * endpoint, tau / (m_eff l), the actuator limit alone (Khadiv et al. 2017,
   * Section V: the swing time is set "to account for acceleration limits"). Its
   * reaction is left to the whole-body solve, whose centroidal angular momentum
   * row lets the trunk absorb it, with the tilt guard as the safety net.
   */
  export function swingBound(input: ISwingBoundInput): number {
    return input.torque / (input.effective * input.length);
  }
  /**
   * Prepare a swinging limb, which reads from the body's native segments its
   * effective mass at its endpoint, kilograms, the endpoint's distance from its
   * first joint, metres, and that joint's declared torque, N m: its strongest
   * axis's bound.
   *
   * The effective mass is the rate of the limb's linear momentum, the reaction
   * the stance carries, sum m_i a_i, and a limb swinging about its first joint
   * accelerates each part by a r_i / l, so the endpoint's acceleration a meets
   * a reaction of (sum m_i r_i / l) a: the limb's first moment about that joint
   * over the endpoint's distance from it (derived).
   */
  export function prepareSwingLeg(
    profile: IAutoMoviePhysicalProfile,
    limb: IAutoMovieFootfallPattern.ILimb,
  ): (
    poses: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[],
  ) => ISwingLegResult {
    const first: IAutoMoviePhysicalJoint | undefined = profile.joints.find(
      (joint: IAutoMoviePhysicalJoint): boolean =>
        joint.child === limb.chain[0],
    );
    const parentAt: number = first
      ? physicalSegmentIndex(profile, first.parent)
      : -1;
    const tipAt: number = physicalSegmentIndex(profile, limb.bone);
    const hipOf = AutoMovieEnginePhysics.preparePhysicalSupportPoint(
      first?.parentFrame.position,
    );
    const endOf = AutoMovieEnginePhysics.preparePhysicalSupportPoint(
      limb.localPoint ?? { x: 0, y: 0, z: 0 },
    );
    const torque: number = first
      ? Math.max(...first.axes.map((axis) => axis.maximumTorque))
      : 0;
    const parts: readonly ISwingLegPart[] = [
      ...limb.chain,
      ...(limb.contacts ?? []),
    ]
      .filter((bone, index, list) => list.indexOf(bone) === index)
      .flatMap((bone: string): ISwingLegPart[] => {
        const index: number = physicalSegmentIndex(profile, bone);
        const segment: IAutoMoviePhysicalSegment | undefined =
          profile.segments[index];
        return segment
          ? [{
              index,
              mass: segment.mass,
              center: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
                segment.centerOfMass,
              ),
            }]
          : [];
      });
    return (
      poses: readonly Pick<
        AutoMovieEngineXpbdBody,
        "translation" | "rotation"
      >[],
    ): ISwingLegResult => {
      function pose(index: number): IAutoMovieRigidTransform | undefined {
        const rigid:
        | Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
        | undefined = poses[index];
        return rigid
          ? { position: rigid.translation(), rotation: rigid.rotation() }
          : undefined;
      }
      const parent: IAutoMovieRigidTransform | undefined =
      first && pose(parentAt);
      const tip: IAutoMovieRigidTransform | undefined = pose(tipAt);
      if (!first || !parent || !tip) return { mass: 0, length: 0, torque: 0 };
      const hip: IAutoMovieVector3 = hipOf(parent);
      const end: IAutoMovieVector3 = endOf(tip);
      const length: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(end, hip),
      );
      if (length <= 0) return { mass: 0, length: 0, torque: 0 };
      let moment: number = 0;
      for (const { index, center, mass } of parts) {
        const at: IAutoMovieRigidTransform | undefined = pose(index);
        if (!at) continue;
        moment +=
        mass *
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(center(at), hip),
        );
      }
      return {
        mass: moment / length,
        length,
        torque,
      };
    };
  }

  /**
   * A recovery swing's clearance, metres: the policy's, lowered so its peak
   * vertical force m_s 32 h / T^2 stays within `LIFT_SHARE` of the weight.
   */
  export function clearance(
    duration: number,
    mass: number,
    leg: number,
    gravity: number,
    height: number,
  ): number {
    return Math.min(
      height,
      (LIFT_SHARE * mass * gravity * duration * duration) /
        (PHYSICAL_BALANCE_CLEARANCE * leg),
    );
  }

  /**
   * Prepare a body, which reads from its native segments and its centre of mass
   * its centroidal angular momentum about it, kg m^2 / s: sum of I_i w_i + m_i
   * (c_i - c) x v_i over its segments, each segment's principal moments turned
   * into the world by its pose and principal axes.
   */
  export function prepareMomentum(
    profile: Pick<IAutoMoviePhysicalProfile, "segments">,
  ): (
    segments: readonly AutoMovieEngineXpbdBody[],
    center: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    return (
      segments: readonly AutoMovieEngineXpbdBody[],
      center: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      let total: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const [index, segment] of profile.segments.entries()) {
        const rigid: AutoMovieEngineXpbdBody | undefined = segments[index];
        if (!rigid) continue;
        const axes: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          rigid.rotation(),
          segment.inertiaRotation,
        );
        const spin: IAutoMovieVector3 = rigid.angvel();
        const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(axes),
          spin,
        );
        const own: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          axes,
          {
            x: segment.inertia.x * local.x,
            y: segment.inertia.y * local.y,
            z: segment.inertia.z * local.z,
          },
        );
        const at: IAutoMovieVector3 = rigid.worldCom();
        const orbit: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(at, center),
            rigid.linvel(),
          ),
          segment.mass,
        );
        total = AutoMovieEngineVector3.add(
        total,
        AutoMovieEngineVector3.add(own, orbit),
      );
      }
      return total;
    };
  }

  /**
   * The capture point's shift for the body's angular momentum, metres: removing
   * it moves the centroidal moment pivot against the motion and costs omega |k|
   * / (m g), toward where the top of the body moves, k x y (Koolen et al., Eqs.
   * 29-30; derived).
   */
  export function spin(
    momentum: IAutoMovieVector3,
    omega: number,
    mass: number,
    gravity: number,
  ): IAutoMovieVector3 {
    const scale: number = omega / (mass * gravity);
    return { x: -momentum.z * scale, y: 0, z: momentum.x * scale };
  }

  /**
   * A lifted swing's drive at its endpoint, newtons: its effective mass carried
   * against gravity and along its path's acceleration, m (g y + a), the
   * feed-forward its joints' motors apply through J^T within their caps; the
   * joints' own servos on the reference fit to the same path correct what
   * remains (Coros, Beaudoin and van de Panne 2010, Section 3; Yin, Loken and
   * van de Panne 2007, Section 3.2).
   *
   * @param input The effective mass, kg; gravity's magnitude, m/s^2; and the
   *   path's acceleration, world m/s^2.
   * @returns The force, world newtons.
   */
  export function swingForce(input: ISwingForceInput): IAutoMovieVector3 {
    return {
      x: input.mass * input.acceleration.x,
      y: input.mass * (input.gravity + input.acceleration.y),
      z: input.mass * input.acceleration.z,
    };
  }

  /** The `input` argument of `swingBound`. */
  export interface ISwingBoundInput {
    /** The limb's effective mass at its endpoint, kg. */
    effective: number;

    /** The endpoint's distance from the limb's first joint, metres. */
    length: number;

    /** The first joint's declared torque, N m. */
    torque: number;
  }

  /** The result of a prepared swinging limb. */
  export interface ISwingLegResult {
    /** The limb's effective mass at its endpoint, kg. */
    mass: number;

    /** The endpoint's distance from the limb's first joint, metres. */
    length: number;

    /** The first joint's declared torque, N m: its strongest axis's bound. */
    torque: number;
  }

  /** The `input` argument of `swingForce`. */
  export interface ISwingForceInput {
    /** The limb's effective mass at its endpoint, kg. */
    mass: number;

    /** Gravity's magnitude, metres per second squared. */
    gravity: number;

    /** The path's acceleration, world metres per second squared. */
    acceleration: IAutoMovieVector3;
  }

  interface IReachMean {
    x: number;
    z: number;
  }

  /** One edge and its outward unit normal. */
  interface IReachEdge {
    a: IAutoMovieVector3;
    nx: number;
    nz: number;
  }

  /** One part of a swinging limb and its place in the profile. */
  interface ISwingLegPart {
    index: number;
    mass: number;
    center: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  }
}
