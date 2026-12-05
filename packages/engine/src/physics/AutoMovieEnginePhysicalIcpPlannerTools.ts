// Ported from IHMC Open Robotics Software (Apache-2.0), 201903_Stable:
// ihmc-common-walking-control-modules/src/main/java/us/ihmc/
// commonWalkingControlModules/capturePoint/CapturePointTools.java EPSILON
// l.23, computeDesiredCornerPointsSingleSupport l.601-642,
// computeDesiredCapturePointPosition l.678-685 and
// computeDesiredCapturePointVelocity l.723-733;
// ihmc-robotics-toolkit/src/main/java/us/ihmc/robotics/math/trajectories/
// VelocityConstrainedPositionTrajectoryGenerator.java initializePolynomials
// l.176-181 and compute l.191-231, with YoPolynomial.java
// setInitialPositionVelocityZeroFinalHighOrderDerivatives l.434-453 and
// compute l.622-641; ihmc-robotics-toolkit/src/main/java/us/ihmc/robotics/
// screwTheory/MovingMidFrameZUpFrame.java updateTransformToParent l.37-60,
// the mid-feet frame of ihmc-humanoid-robotics/src/main/java/us/ihmc/
// humanoidRobotics/frames/HumanoidReferenceFrames.java l.141.
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * The closed forms and frames of IHMC 201903's ICP planner, on the floor.
 *
 * Points are world X and Z in metres, rates in metres per second, times in
 * seconds and `ω` the pendulum's rate per second.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CapturePointTools.java
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-robotics-toolkit/src/main/java/us/ihmc/robotics/math/trajectories/VelocityConstrainedPositionTrajectoryGenerator.java
 */
export namespace AutoMovieEnginePhysicalIcpPlannerTools {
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
  export const EPSILON: number = 1.0e-15;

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
    const dx: number = initial.x - pivot.x;
    const dz: number = initial.z - pivot.z;
    if (Math.hypot(dx, dz) <= EPSILON)
      return (): IState => ({
        position: { ...initial },
        velocity: { x: 0, z: 0 },
      });
    return (t: number): IState => {
      const growth: number = Math.exp(omega * t);
      const rate: number = omega * growth;
      return {
        position: interpolate(pivot, initial, growth),
        velocity: { x: dx * rate, z: dz * rate },
      };
    };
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
    const entries: (IFloor | undefined)[] = new Array<IFloor | undefined>(
      input.count,
    );
    const exits: (IFloor | undefined)[] = new Array<IFloor | undefined>(
      input.count,
    );
    let next: IFloor = input.entries[input.count]!;
    for (let i: number = input.count - 1; i >= 0; i--) {
      const swing: number | undefined = input.swings[i];
      if (swing === undefined) {
        next = input.entries[i]!;
        exits[i] = undefined;
        entries[i] = undefined;
        continue;
      }
      const split: number = input.swingSplits[i]!;
      const onEntry: number =
        swing * split + input.transfers[i]! * (1.0 - input.transferSplits[i]!);
      const onExit: number =
        swing * (1.0 - split) +
        input.transfers[i + 1]! * input.transferSplits[i + 1]!;
      exits[i] = interpolate(
        input.exits[i]!,
        next,
        Math.exp(-input.omega * onExit),
      );
      entries[i] = interpolate(
        input.entries[i]!,
        exits[i]!,
        Math.exp(-input.omega * onEntry),
      );
      next = entries[i]!;
    }
    return { entries, exits };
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
    const T: number = cubic.duration;
    const instant: boolean = Math.abs(T) <= Number.MIN_VALUE;
    function axis(
      z0: number,
      v0: number,
      z1: number,
      v1: number,
    ): (t: number) => [number, number] {
      const a2: number = ((3 * (z1 - z0)) / T - 2 * v0 - v1) / T;
      const a3: number = ((2 * (z0 - z1)) / T + v0 + v1) / (T * T);
      const b2: number = 2 * a2;
      const b3: number = 3 * a3;
      return (t: number): [number, number] => [
        z0 + v0 * t + a2 * t * t + a3 * t * t * t,
        v0 + b2 * t + b3 * t * t,
      ];
    }
    const atX: (t: number) => [number, number] = axis(
      cubic.initial.x,
      cubic.initialVelocity.x,
      cubic.final.x,
      cubic.finalVelocity.x,
    );
    const atZ: (t: number) => [number, number] = axis(
      cubic.initial.z,
      cubic.initialVelocity.z,
      cubic.final.z,
      cubic.finalVelocity.z,
    );
    return (t: number): IState => {
      if (t < 0.0)
        return { position: { ...cubic.initial }, velocity: { x: 0, z: 0 } };
      if (t > T)
        return { position: { ...cubic.final }, velocity: { x: 0, z: 0 } };
      if (instant)
        return {
          position: { ...cubic.initial },
          velocity: { ...cubic.initialVelocity },
        };
      const [x, vx] = atX(t);
      const [z, vz] = atZ(t);
      return { position: { x, z }, velocity: { x: vx, z: vz } };
    };
  }

  /** A capture point and its rate in a frame's own coordinates. */
  export interface IAttached {
    /** The point in the frame, x forward and y to the left, metres. */
    position: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Its rate in the frame, metres per second. */
    velocity: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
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
    frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
  ): (state: IState) => IAttached {
    const f: IFloor = frame.forward;
    const local: (
      point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
    ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
      AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(frame);
    return (state: IState): IAttached => ({
      position: local(state.position),
      velocity: {
        x: state.velocity.x * f.x + state.velocity.z * f.z,
        y: state.velocity.x * f.z - state.velocity.z * f.x,
      },
    });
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
    frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
  ): (attached: IAttached) => IState {
    const f: IFloor = frame.forward;
    const world: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => IFloor = AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(frame);
    return (attached: IAttached): IState => ({
      position: world(attached.position),
      velocity: {
        x: attached.velocity.x * f.x + attached.velocity.y * f.z,
        z: attached.velocity.x * f.z - attached.velocity.y * f.x,
      },
    });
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
    return {
      position: interpolate(a.position, b.position, ratio),
      velocity: interpolate(a.velocity, b.velocity, ratio),
    };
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
    left: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
    right: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
    fallback: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
  ): AutoMovieEnginePhysicalPlanarPolygon.IFrame {
    const origin: IFloor = interpolate(left.origin, right.origin, 0.5);

    // The reference's x axis is (-v_y, v_x) for v = right - left in its z-up
    // frame, where y is left; on the floor that y is -z, so the axis is
    // (v_z, -v_x) in world x and z.
    const v: IFloor = {
      x: right.origin.x - left.origin.x,
      z: right.origin.z - left.origin.z,
    };
    const axis: IFloor = { x: v.z, z: -v.x };
    const length2: number = axis.x * axis.x + axis.z * axis.z;
    if (length2 < 1.0e-7) return { origin, forward: { ...fallback.forward } };
    const length: number = Math.sqrt(length2);
    return { origin, forward: { x: axis.x / length, z: axis.z / length } };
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
    return {
      x: (1.0 - alpha) * a.x + alpha * b.x,
      z: (1.0 - alpha) * a.z + alpha * b.z,
    };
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
