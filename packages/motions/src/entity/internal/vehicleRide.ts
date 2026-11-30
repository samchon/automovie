import {
  AutoMovieEngineMotionGroundFit,
  AutoMovieEngineMotionSuspension,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieMotionSuspension,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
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
   * One vehicle variant's readers on a course: the root and the links' values
   * at a state and its film second, the cycles and the added instants.
   */
  export interface IRide<Link extends string> {
    root(
      state: IAutoMovieMotionCourse.IState,
      seconds: number,
    ): IAutoMovieRigidTransform;
    travels(
      state: IAutoMovieMotionCourse.IState,
      seconds: number,
    ): Partial<Record<Link, number>>;
    cycles: IAutoMovieMotionCycle[];
    instants: IAutoMovieMotionEntityPlan.IInstant[];
    /* Whether the root is the course's own placement, so its rate is closed. */
    analytic: boolean;
    /* Whether the pose holds once the course ends. */
    settles: boolean;
  }

  /* A body fitted on a surface at each second. */
  export interface IFitted {
    at(
      state: IAutoMovieMotionCourse.IState,
      seconds: number,
    ): IAutoMovieMotionGroundFit.IFit;
  }

  /*
   * Fit a body's support points on its surface; refuse points no plane
   * carries, probed once, since the points are fixed in the body.
   */
  export function fitted(
    surface: (seconds: number) => IAutoMovieMotionGround,
    course: IAutoMovieMotionCourse.IPlan,
    contacts: readonly IAutoMovieVector3[],
  ): IFitted | IAutoMovieMotionVehicleDrive.IFailure {
    function at(
      state: IAutoMovieMotionCourse.IState,
      seconds: number,
    ):
      | IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IFit>
      | IAutoMovieMotionGroundFit.IFailure {
      return AutoMovieEngineMotionGroundFit.fit({
        contacts,
        placement: state.placement,
        ground: surface(seconds),
      });
    }
    const start: number = course.knots[0]!;
    const probe: ReturnType<typeof at> = at(course.at(start), start);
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
    return {
      at: (
        state: IAutoMovieMotionCourse.IState,
        seconds: number,
      ): IAutoMovieMotionGroundFit.IFit =>
        (
          at(
            state,
            seconds,
          ) as IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IFit>
        ).value,
    };
  }

  /*
   * Prepare the sprung body under the chassis's acceleration: along the
   * chassis's forward the speed's gain, across it the centripetal `v² κ`,
   * both flipped on a reversed stretch where the chassis faces against its
   * travel. The course's knots are the acceleration's breaks, so the
   * oscillator is exact on its piecewise-smooth drive.
   */
  export function spring(
    suspension: IAutoMovieVehicle.ISuspension,
    course: IAutoMovieMotionCourse.IPlan,
  ):
    | IAutoMovieMotionSuspension.IPrepared
    | IAutoMovieMotionVehicleDrive.IFailure {
    const prepared:
      | IAutoMovieMotionSuspension.ISuccess
      | IAutoMovieMotionSuspension.IFailure =
      AutoMovieEngineMotionSuspension.prepare({
        acceleration: (seconds: number): IAutoMovieVector3 => {
          const state: IAutoMovieMotionCourse.IState = course.at(seconds);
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
        from: course.knots[0]!,
        to: course.knots.at(-1)!,
        breaks: course.knots,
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
   * The root's closed-form derivatives on a level course: velocity along the
   * travel, the yaw rate `v κ` about `+Y`, and the tangential gain plus the
   * centripetal `v² κ` toward the travel's left.
   */
  export function rate(
    state: IAutoMovieMotionCourse.IState,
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
      transform: rigid(state.placement),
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

  /* A course placement as a rigid transform. */
  export function rigid(
    placement: IAutoMovieTransform,
  ): IAutoMovieRigidTransform {
    return {
      position: { ...placement.translation },
      rotation: { ...placement.rotation },
    };
  }

  /* A frame offset in a placement's own frame. */
  export function compose(
    base: IAutoMovieRigidTransform,
    offset: IAutoMovieTransform,
  ): IAutoMovieRigidTransform {
    const moved: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      base.rotation,
      offset.translation,
    );
    return {
      position: {
        x: base.position.x + moved.x,
        y: base.position.y + moved.y,
        z: base.position.z + moved.z,
      },
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(base.rotation, offset.rotation),
      ),
    };
  }

  /* The vehicle's forward axis. */
  export const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
}
