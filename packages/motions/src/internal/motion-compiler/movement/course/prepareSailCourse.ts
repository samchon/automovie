import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionSail,
  AutoMovieCoreMotionTrajectory,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionCourseSail,
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTrajectoryIntegrationError,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";

/**
 * Sail at the speed, leeway and heel the wind gives, and turn through it.
 *
 * The steady state and the turn are `AutoMovieCoreMotionSail`'s, after
 * hrosailing `c5ac756`, `hrosailing/core/computing.py`. The way made good in a
 * turn has no closed form, so it is integrated once by the Dormand-Prince 5(4)
 * pair with its continuous extension and read from there.
 *
 * The kernel refuses a heading too close to the wind, a turn that crosses
 * neither bow nor stern and a heel past the hull's limit.
 *
 * @param course The hull, the sails, the wind and the turn.
 * @param location Where a finding lies.
 * @param start The film second the hull passes its still frame.
 * @returns The root and its boom. Only a turn gives it a clock and the
 *   `boom crosses` cue.
 */
export function prepareSailCourse(
  course: IAutoMovieMotionCourseSail,
  location: IAutoMovieErrorLocation,
  start: number,
): MovementResult<IMovementRoot> {
  const { hull, sails, wind, heading, density, turn, placement }: IAutoMovieMotionCourseSail =
    course;
  const before: AutoMovieCoreMotionSail.ISail = {
    hull,
    sails,
    wind,
    heading,
    ...(density === undefined ? {} : { density }),
  };
  const steady: ReturnType<typeof AutoMovieCoreMotionSail.steady> =
    locateMovementFindings(
      AutoMovieCoreMotionSail.steady(before),
      "$input.course",
      location,
    );
  if (!steady.success) return steady;
  const still: IAutoMovieRigidTransform = placement ?? {
    position: AutoMovieCoreVector3.create(),
    rotation: AutoMovieCoreQuaternion.identity(),
  };
  const place: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareCompose(still);
  const attitude: ReturnType<typeof AutoMovieCoreQuaternion.prepareFromEuler> =
    AutoMovieCoreQuaternion.prepareFromEuler();
  const entered: AutoMovieCoreMotionSail.ITurnState = {
    ...steady.value,
    heading,
  };
  const way: IAutoMovieVector3 = made(entered);
  if (turn === undefined)
    return {
      ...steady,
      value: {
        span: null,
        instants: [],
        at: (t: number): IAutoMovieRigidTransform =>
          pose(AutoMovieCoreVector3.scale(way, t - start), entered),
        rate: (t: number): IAutoMovieMotionFrameSample => ({
          transform: pose(AutoMovieCoreVector3.scale(way, t - start), entered),
          velocity: AutoMovieCoreQuaternion.rotateVector(still.rotation, way),
          angularVelocity: AutoMovieCoreVector3.create(),
          acceleration: AutoMovieCoreVector3.create(),
        }),
        boom: (): number => entered.boom,
      },
    };

  const turned: ReturnType<typeof AutoMovieCoreMotionSail.turn> =
    locateMovementFindings(
      AutoMovieCoreMotionSail.turn({
        before,
        heading: turn.heading,
        start: turn.start,
        rate: turn.rate,
        acceleration: turn.acceleration,
      }),
      "$input.course.turn",
      { ...location, filmTime: turn.start },
    );
  if (!turned.success) return turned;
  const { at, crossing, end }: AutoMovieCoreMotionSail.ITurnPlan = turned.value;
  const helm: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    way,
    turn.start - start,
  );
  const drifted: IAutoMovieResult<
    IAutoMovieIntegrateMotionTrajectory.ITrajectory,
    IAutoMovieTrajectoryIntegrationError
  > = AutoMovieCoreMotionTrajectory.integrateMotionTrajectory({
    f: (t: number): IAutoMovieIntegrateMotionTrajectory.IRate => {
      const { x, z }: IAutoMovieVector3 = made(at(t));
      return { dx: [x, z] };
    },
    x0: [helm.x, helm.z],
    start: turn.start,
    end,
    tolerance: {
      relative: 0,
      absolute: AutoMovieCoreFilmTolerance.REFINEMENT,
      blocks: [2],
    },
  });
  if (!drifted.success)
    return refuseMovement(
      {
        kind: "range",
        path: "$input.course.turn",
        value: drifted.errors[0]!.time,
        expected: "a turn whose way made good can be integrated",
        reason: drifted.errors[0]!.reason,
        fix: "Turn at a lower rate or acceleration.",
        location: { ...location, filmTime: drifted.errors[0]!.time },
      },
      null,
    );
  const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = drifted.value;
  const left: AutoMovieCoreMotionSail.ITurnState = at(end);
  const leaving: IAutoMovieVector3 = made(left);
  const [x, z]: number[] = path.at(end).x;
  const done: IAutoMovieVector3 = { x: x!, y: 0, z: z! };
  return {
    ...turned,
    value: {
      span: { start, end },
      instants: [{ name: "boom crosses", time: crossing }],
      at: (t: number): IAutoMovieRigidTransform => {
        if (t <= turn.start)
          return pose(AutoMovieCoreVector3.scale(way, t - start), entered);
        if (t >= end)
          return pose(
            AutoMovieCoreVector3.addScaled(done, leaving, t - end),
            left,
          );
        const [x, z]: number[] = path.at(t).x;
        return pose({ x: x!, y: 0, z: z! }, at(t));
      },
      rate: (): null => null,
      boom: (t: number): number =>
        t <= turn.start ? entered.boom : t >= end ? left.boom : at(t).boom,
    },
  };

  /** The speed ahead and to leeward in the still frame. */
  function made(state: AutoMovieCoreMotionSail.ITurnState): IAutoMovieVector3 {
    const radians: number = AutoMovieCoreQuaternion.DEG2RAD;
    const drift: number = state.speed * Math.tan(state.leeway * radians);
    const sin: number = Math.sin(state.heading * radians);
    const cos: number = Math.cos(state.heading * radians);
    return {
      x: state.speed * sin + drift * cos,
      y: 0,
      z: state.speed * cos - drift * sin,
    };
  }

  function pose(
    position: IAutoMovieVector3,
    state: AutoMovieCoreMotionSail.ITurnState,
  ): IAutoMovieRigidTransform {
    const rotation: IAutoMovieQuaternion = attitude({
      x: 0,
      y: state.heading,
      z: state.heel,
      order: "YXZ",
    });
    return place({ position, rotation });
  }
}
