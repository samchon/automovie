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
 * The stance balance's swing terms.
 *
 * A step's reach, the swinging leg's bound, mass and clearance, the body's
 * momentum and spin, and the swing's force.
 */
export namespace AutoMovieEnginePhysicalStanceSwing {
  /**
   * Prepare a convex polygon's room reader: travel to its edge, metres.
   *
   * The room is the least `(n · (a - p)) / (n · d)` over the edges with
   * `n · d > 0`; zero from outside. A point on an edge keeps its room inward
   * and none outward, with no ray crossing for round-off to decide.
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

  /** The weight share a swing's clearance may ask at its peak (stated). */
  export const LIFT_SHARE: number = 0.2;

  /**
   * The swing's peak acceleration `τ / (m_eff l)`, m/s².
   *
   * The actuator limit alone (Khadiv et al. 2017, Section V); the whole-body
   * solve's momentum row lets the trunk absorb the reaction.
   */
  export function swingBound(input: ISwingBoundInput): number {
    return input.torque / (input.effective * input.length);
  }
  /**
   * Prepare a swinging limb's endpoint mass, reach and first-joint torque.
   *
   * Units are kilograms, metres and N m; the torque is the strongest axis's
   * bound. Each part accelerates by `a r_i / l`, so the effective mass is
   * `Σ m_i r_i / l`, the first moment over the reach (derived).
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
   * A recovery swing's clearance, metres.
   *
   * The policy's, lowered so the peak force `m_s 32 h / T²` stays within
   * `LIFT_SHARE` of the weight.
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
   * Prepare a body's centroidal angular momentum reader, kg m² / s.
   *
   * `Σ I_i ω_i + m_i (c_i - c) × v_i`, each segment's principal moments
   * turned into the world by its pose and principal axes.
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
   * The capture point's shift for the body's angular momentum, metres.
   *
   * `ω |k| / (m g)` along `k × y`, where the body's top moves (Koolen et al.,
   * Eqs. 29-30; derived).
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
   * A lifted swing's endpoint drive `m (g y + a)`, newtons.
   *
   * The feed-forward the motors apply through `Jᵀ`; the joint servos correct
   * the rest (Coros et al. 2010, Section 3; Yin et al. 2007, Section 3.2).
   *
   * @param input The effective mass, kg; gravity's magnitude, m/s²; and the
   *   path's acceleration, world m/s².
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
