import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieVector3,
} from "@automovie/interface";
import { clearancePhysicalStanceSwing } from "../internal/physical-stance/clearancePhysicalStanceSwing";
import { PHYSICAL_STANCE_SWING_LIFT_SHARE } from "../internal/physical-stance/PHYSICAL_STANCE_SWING_LIFT_SHARE";
import { preparePhysicalStanceSwingLeg } from "../internal/physical-stance/preparePhysicalStanceSwingLeg";
import { preparePhysicalStanceSwingMomentum } from "../internal/physical-stance/preparePhysicalStanceSwingMomentum";
import { preparePhysicalStanceSwingReach } from "../internal/physical-stance/preparePhysicalStanceSwingReach";
import { spinPhysicalStanceSwing } from "../internal/physical-stance/spinPhysicalStanceSwing";
import { swingPhysicalStanceSwingBound } from "../internal/physical-stance/swingPhysicalStanceSwingBound";
import { swingPhysicalStanceSwingForce } from "../internal/physical-stance/swingPhysicalStanceSwingForce";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";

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
    return preparePhysicalStanceSwingReach(polygon);
  }

  /** The weight share a swing's clearance may ask at its peak (stated). */
  export const LIFT_SHARE: number = PHYSICAL_STANCE_SWING_LIFT_SHARE;

  /**
   * The swing's peak acceleration `τ / (m_eff l)`, m/s².
   *
   * The actuator limit alone (Khadiv et al. 2017, Section V); the whole-body
   * solve's momentum row lets the trunk absorb the reaction.
   */
  export function swingBound(input: ISwingBoundInput): number {
    return swingPhysicalStanceSwingBound(input);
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
    return preparePhysicalStanceSwingLeg(profile, limb);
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
    return clearancePhysicalStanceSwing(duration, mass, leg, gravity, height);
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
    return preparePhysicalStanceSwingMomentum(profile);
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
    return spinPhysicalStanceSwing(momentum, omega, mass, gravity);
  }

  /**
   * A lifted swing's endpoint drive `m (g y + a)`, newtons.
   *
   * The feed-forward the motors apply through `Jᵀ`; the joint servos correct
   * the rest (Coros et al. 2010, Section 3; Yin et al. 2007, Section 3.2).
   *
   * @param input The effective mass, kg; gravity's magnitude, m/s²; and the
   *   path's acceleration, world m/s².
   * @param input The effective mass, kg; gravity's magnitude, m/s^2; and the
   *   path's acceleration, world m/s^2.
   * @returns The force, world newtons.
   */
  export function swingForce(input: ISwingForceInput): IAutoMovieVector3 {
    return swingPhysicalStanceSwingForce(input);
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
}
