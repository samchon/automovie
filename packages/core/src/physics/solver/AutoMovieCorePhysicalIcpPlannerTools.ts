import { PHYSICAL_ICP_PLANNER_TOOLS_EPSILON } from "../../internal/icp-planner/PHYSICAL_ICP_PLANNER_TOOLS_EPSILON";
import { blendPhysicalIcpPlannerTools } from "../../internal/icp-planner/blendPhysicalIcpPlannerTools";
import { cornerPhysicalIcpPlannerToolsPoints } from "../../internal/icp-planner/cornerPhysicalIcpPlannerToolsPoints";
import { interpolatePhysicalIcpPlannerTools } from "../../internal/icp-planner/interpolatePhysicalIcpPlannerTools";
import { midPhysicalIcpPlannerToolsFeet } from "../../internal/icp-planner/midPhysicalIcpPlannerToolsFeet";
import { preparePhysicalIcpPlannerToolsAttach } from "../../internal/icp-planner/preparePhysicalIcpPlannerToolsAttach";
import { preparePhysicalIcpPlannerToolsCapturePoint } from "../../internal/icp-planner/preparePhysicalIcpPlannerToolsCapturePoint";
import { preparePhysicalIcpPlannerToolsCubic } from "../../internal/icp-planner/preparePhysicalIcpPlannerToolsCubic";
import { preparePhysicalIcpPlannerToolsDetach } from "../../internal/icp-planner/preparePhysicalIcpPlannerToolsDetach";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../collision/AutoMovieCorePhysicalPlanarPolygon";

/**
 * The closed forms and frames of IHMC 201903's ICP planner, on the floor.
 *
 * Points are world X and Z in metres, rates in metres per second, times in
 * seconds and `ω` the pendulum's rate per second.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CapturePointTools.java
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-robotics-toolkit/src/main/java/us/ihmc/robotics/math/trajectories/VelocityConstrainedPositionTrajectoryGenerator.java
 */
export namespace AutoMovieCorePhysicalIcpPlannerTools {
  /** A point or vector on the floor: world x and z. */
  export interface IFloor {
    /** World x. */
    x: number;

    /** World z. */
    z: number;
  }

  /** A capture point and its rate. */
  export interface IState {
    /** The capture point, metres. */
    position: IFloor;

    /** Its rate, metres per second. */
    velocity: IFloor;
  }

  /** The distance a capture point stays on its pivot within, metres (l.23). */
  export const EPSILON: number = PHYSICAL_ICP_PLANNER_TOOLS_EPSILON;

  /**
   * Prepare the capture point's drift over a constant pivot.
   *
   * The point is the pivot plus `e^(ωt)` times the offset, its rate `ω` times
   * that; within `EPSILON` of the pivot it stays (l.678-685, l.723-733).
   *
   * @param omega The pendulum's rate, per second.
   * @param initial The initial capture point.
   * @param pivot The constant pivot.
   * @returns The reader of the capture point and its rate `t` seconds after the
   *   initial point.
   */
  export function prepareCapturePoint(
    omega: number,
    initial: IFloor,
    pivot: IFloor,
  ): (t: number) => IState {
    return preparePhysicalIcpPlannerToolsCapturePoint(omega, initial, pivot);
  }

  /**
   * Compute each single support's entry and exit corner points backward.
   *
   * With two pivots per support (l.601-642), the exit corner lies between the
   * exit pivot and the next entry corner by `e^(-ω t_exit)`, the entry corner
   * between the entry pivot and the exit corner by `e^(-ω t_entry)`.
   * `t_entry` is the swing's split share plus the previous transfer's share
   * after its split; `t_exit` the rest. A step without a swing passes its
   * entry pivot back as the next entry corner.
   *
   * @param input The entry and exit pivots, one more than the corners; the
   *   swing durations and swing splits per step; the transfer durations and
   *   transfer splits per step, one more than the steps; the number of corner
   *   pairs; and omega.
   * @returns The entry and exit corner points, undefined where skipped.
   */
  export function cornerPoints(input: ICornerPointsInput): ICornerPointsResult {
    return cornerPhysicalIcpPlannerToolsPoints(input);
  }

  /** A cubic per axis from an initial to a final point and rate. */
  export interface ICubic {
    /** The cubic's duration, seconds. */
    duration: number;

    /** The initial point. */
    initial: IFloor;

    /** The initial rate. */
    initialVelocity: IFloor;

    /** The final point. */
    final: IFloor;

    /** The final rate. */
    finalVelocity: IFloor;
  }

  /**
   * Prepare a velocity-constrained cubic's reader (l.191-231).
   *
   * Outside its span the endpoint rests; a zero duration gives the initial
   * point and rate. The coefficients solve the four position and velocity
   * rows (`YoPolynomial` l.434-453): `a0 = z0`, `a1 = v0`,
   * `a2 = (3 (z1 - z0) / T - 2 v0 - v1) / T`,
   * `a3 = (2 (z0 - z1) / T + v0 + v1) / T²`.
   *
   * @param cubic The cubic.
   * @returns The reader of the point and its rate `t` seconds after the
   *   cubic's start.
   */
  export function prepareCubic(cubic: ICubic): (t: number) => IState {
    return preparePhysicalIcpPlannerToolsCubic(cubic);
  }

  /** A capture point and its rate in a frame's own coordinates. */
  export interface IAttached {
    /** The point in the frame, x forward and y to the left, metres. */
    position: AutoMovieCorePhysicalPlanarPolygon.IPoint;

    /** Its rate in the frame, metres per second. */
    velocity: AutoMovieCorePhysicalPlanarPolygon.IPoint;
  }

  /**
   * Prepare a floor state's expression in a frame, as Euclid's `changeFrame`.
   *
   * The point moves by the frame's transform, the vector by its rotation.
   *
   * @param frame The frame.
   * @returns The reader of a floor state in the frame.
   */
  export function prepareAttach(
    frame: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  ): (state: IState) => IAttached {
    return preparePhysicalIcpPlannerToolsAttach(frame);
  }

  /**
   * Prepare a frame state's return to the floor, as `setMatchingFrame`.
   *
   * The inverse of `prepareAttach` for the frame's current pose.
   *
   * @param frame The frame as it is now.
   * @returns The reader of a frame state on the floor.
   */
  export function prepareDetach(
    frame: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  ): (attached: IAttached) => IState {
    return preparePhysicalIcpPlannerToolsDetach(frame);
  }

  /**
   * Interpolate two states, position and rate alike (l.423-446).
   *
   * @param a The state at ratio 0.
   * @param b The state at ratio 1.
   * @param ratio The ratio.
   * @returns The interpolated state.
   */
  export function blend(a: IState, b: IState, ratio: number): IState {
    return blendPhysicalIcpPlannerTools(a, b, ratio);
  }

  /**
   * The mid-feet frame between two soles (`MovingMidFrameZUpFrame` l.37-60).
   *
   * Its origin is halfway, its forward axis perpendicular to left-to-right
   * with the left sole on its left. Soles within `√1e-7` m keep the
   * fallback's rotation, as the reference keeps its previous one (l.55-56).
   *
   * @param left The left sole frame.
   * @param right The right sole frame.
   * @param fallback The frame whose forward axis to keep for coincident soles.
   * @returns The mid-feet frame.
   */
  export function midFeet(
    left: AutoMovieCorePhysicalPlanarPolygon.IFrame,
    right: AutoMovieCorePhysicalPlanarPolygon.IFrame,
    fallback: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  ): AutoMovieCorePhysicalPlanarPolygon.IFrame {
    return midPhysicalIcpPlannerToolsFeet(left, right, fallback);
  }

  /**
   * Interpolate `(1 - alpha) a + alpha b`, as Euclid's `interpolate`.
   *
   * Outside `[0, 1]` it extrapolates.
   *
   * @param a The point at alpha 0.
   * @param b The point at alpha 1.
   * @param alpha The fraction.
   * @returns The interpolated point.
   */
  export function interpolate(a: IFloor, b: IFloor, alpha: number): IFloor {
    return interpolatePhysicalIcpPlannerTools(a, b, alpha);
  }

  /** The `input` argument of `cornerPoints`. */
  export interface ICornerPointsInput {
    /** The entry pivots, one more than the corner pairs. */
    entries: readonly IFloor[];

    /** The exit pivots, one more than the corner pairs. */
    exits: readonly IFloor[];

    /** Each step's swing duration, seconds; undefined for no swing. */
    swings: readonly (number | undefined)[];

    /** Each step's swing split, the share of the swing on the entry pivot. */
    swingSplits: readonly number[];

    /** The transfer durations, seconds, one more than the steps. */
    transfers: readonly number[];

    /** Each transfer's split, the share of the transfer before it. */
    transferSplits: readonly number[];

    /** The number of corner pairs. */
    count: number;

    /** The pendulum's natural frequency, per second. */
    omega: number;
  }

  /** The result of `cornerPoints`. */
  export interface ICornerPointsResult {
    /** Each single support's entry corner; undefined where skipped. */
    entries: (IFloor | undefined)[];

    /** Each single support's exit corner; undefined where skipped. */
    exits: (IFloor | undefined)[];
  }
}
