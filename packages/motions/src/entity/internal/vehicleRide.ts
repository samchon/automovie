import {
  AutoMovieEngineMotionGroundFit,
  AutoMovieEngineMotionSuspension,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieMotionPose,
  IAutoMovieMotionSuspension,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

/*
 * What every vehicle variant shares: the readers a variant returns, the body
 * fitted on its surface, the sprung body, and the root's closed-form rate.
 */
export namespace vehicleRide {
  /*
   * One vehicle variant's pose at a trajectory state, its cycles and instants.
   */
  export interface IRide<Link extends string> {
    pose(
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link>;
    cycles: IAutoMovieMotionCycle[];
    instants: IAutoMovieMotionEntityPlan.IInstant[];
    /* Whether the root is the trajectory's own placement, so its rate is closed. */
    analytic: boolean;
    /* Whether the pose holds once the trajectory ends. */
    settles: boolean;
  }

  /* A body fitted on a surface at a trajectory state and time. */
  export type Fitted = (
    state: IAutoMovieMotionTrajectory.IState,
    t: number,
  ) => ISupport;

  /*
   * Probe the fixed support points once and fit them to the surface at each time.
   * A strut uses the ordered residual pass, including heights at earlier contacts.
   */
  export function fitted(
    surface: (t: number) => IAutoMovieMotionGround,
    trajectory: IAutoMovieMotionTrajectory.IPlan,
    contacts: readonly IAutoMovieVector3[],
    result: "placement" | "residuals",
  ): Fitted | IAutoMovieMotionVehicleDriveFailure {
    const fit:
      | ReturnType<typeof AutoMovieEngineMotionGroundFit.prepareFit>
      | ReturnType<typeof AutoMovieEngineMotionGroundFit.preparePlacement> =
      result === "residuals"
        ? AutoMovieEngineMotionGroundFit.prepareFit({ contacts })
        : AutoMovieEngineMotionGroundFit.preparePlacement({ contacts });
    function at(
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ):
      | IAutoMovieMotionGroundFit.ISuccess<ISupport>
      | IAutoMovieMotionGroundFit.IFailure {
      return fit(state.placement, surface(t));
    }
    const start: number = trajectory.knots[0]!;
    const probe: ReturnType<typeof at> = at(trajectory.at(start), start);
    if (!probe.success)
      return {
        success: false,
        axis: "vehicle.samples",
        value: contacts.length,
        feasible: null,
        reason: probe.reason,
        fix: "give at least three support points not on one line",
      };
    // The probe admitted the points, and a fit depends on nothing else that
    // can fail, so every later read succeeds.
    return (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): ISupport =>
      (at(state, t) as IAutoMovieMotionGroundFit.ISuccess<ISupport>).value;
  }

  /*
   * Prepare the sprung body under the chassis's acceleration: along the
   * chassis's forward the speed's gain, across it the centripetal `v² κ`,
   * both flipped on a reversed stretch where the chassis faces against its
   * travel. The trajectory's knots are the acceleration's breaks, so the
   * oscillator is exact on its piecewise-smooth drive.
   */
  export function spring(
    suspension: IAutoMovieVehicle.ISuspension,
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ):
    | IAutoMovieMotionSuspension.IPrepared
    | IAutoMovieMotionVehicleDriveFailure {
    const prepared:
      | IAutoMovieMotionSuspension.ISuccess
      | IAutoMovieMotionSuspension.IFailure =
      AutoMovieEngineMotionSuspension.prepare({
        acceleration: (t: number): IAutoMovieVector3 => {
          const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
          const sign: number = state.reverse ? -1 : 1;
          return {
            x: sign * state.speed * state.speed * state.curvature,
            y: 0,
            z: sign * state.acceleration,
          };
        },
        pitch: suspension.pitch,
        roll: suspension.roll,
        heave: suspension.heave,
        start: trajectory.knots[0]!,
        end: trajectory.knots.at(-1)!,
        breaks: trajectory.knots,
      });
    if (prepared.success) return prepared.value;
    return {
      success: false,
      axis: "vehicle.suspension",
      value: 0,
      feasible: null,
      reason: prepared.reason,
      fix: "give positive frequencies and nonnegative damping ratios",
    };
  }

  /*
   * The root's closed-form derivatives on a level trajectory: velocity along the
   * travel, the yaw rate `v κ` about `+Y`, and the tangential gain plus the
   * centripetal `v² κ` toward the travel's left.
   */
  export function rate(
    state: IAutoMovieMotionTrajectory.IState,
  ): IAutoMovieMotionFrameSample | null {
    if (state.grade !== 0) return null;
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      FORWARD,
    );
    const sign: number = state.reverse ? -1 : 1;
    const travel: IAutoMovieVector3 = {
      x: sign * forward.x,
      y: 0,
      z: sign * forward.z,
    };
    const left: IAutoMovieVector3 = { x: travel.z, y: 0, z: -travel.x };
    const turn: number = state.speed * state.speed * state.curvature;
    return {
      transform: {
        position: state.placement.translation,
        rotation: state.placement.rotation,
      },
      velocity: {
        x: state.speed * travel.x,
        y: 0,
        z: state.speed * travel.z,
      },
      angularVelocity: { x: 0, y: state.speed * state.curvature, z: 0 },
      acceleration: {
        x: state.acceleration * travel.x + turn * left.x,
        y: 0,
        z: state.acceleration * travel.z + turn * left.z,
      },
    };
  }

  /* The body's placement and the residuals when its struts use them. */
  interface ISupport {
    placement: IAutoMovieTransform;
    residuals?: readonly number[];
  }

  /* The vehicle's forward axis. */
  export const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
}
