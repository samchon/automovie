import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { hipPhysicalStanceHipReach } from "../internal/physical-stance/hipPhysicalStanceHipReach";
import { PHYSICAL_STANCE_HIP_RANGE } from "../internal/physical-stance/PHYSICAL_STANCE_HIP_RANGE";
import { preparePhysicalStanceHip } from "../internal/physical-stance/preparePhysicalStanceHip";
import { preparePhysicalStanceHipExceeds } from "../internal/physical-stance/preparePhysicalStanceHipExceeds";
import { preparePhysicalStanceHipInertia } from "../internal/physical-stance/preparePhysicalStanceHipInertia";
import { preparePhysicalStanceHipRoom } from "../internal/physical-stance/preparePhysicalStanceHipRoom";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";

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
    return preparePhysicalStanceHipInertia(profile);
  }

  /**
   * The trunk excursion a hip strategy may spend, radians.
   *
   * Half of Stephens's 0.5 rad range (2011, Table 4.1), since the recovery
   * tests count 0.5 rad as tipped (stated).
   */
  export const HIP_RANGE: number = PHYSICAL_STANCE_HIP_RANGE;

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
    return preparePhysicalStanceHip(prepared);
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
   * @returns From the segments and each stance limb's place with the point and
   *   normal force its foot carries, world metres and newtons, the reader of
   *   the axis, world, unit length: the moment, N m; zero without a stance hip.
   */
  export function prepareHipRoom(
    prepared: IPrepareHipRoomInput,
  ): (input: IHipRoomInput) => (axis: IAutoMovieVector3) => number {
    return preparePhysicalStanceHipRoom(prepared);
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
   * @param input The torque, N m; the trunk's inertia, kg m^2; the angle left,
   *   radians; the body's mass, kg; gravity, m/s^2; and the pendulum's
   *   frequency, per second.
   * @returns The reach, metres; zero without torque, inertia or angle.
   */
  export function hipReach(input: IHipReachInput): number {
    return hipPhysicalStanceHipReach(input);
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
   * @returns From the support, the capture point with spin and the spin's shift,
   *   world metres, the hip strategy's reach along an outward direction, metres,
   *   and the capture point's distance past the support at the previous
   *   controller step, metres, if it was measured, whether a step is due.
   */
  export function prepareExceeds(
    margin: number,
  ): (input: IExceedsInput) => boolean {
    return preparePhysicalStanceHipExceeds(margin);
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
