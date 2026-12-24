import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMoviePhysicsTrajectory as Trajectory } from "@automovie/physics";

import type { prepareSail } from "./prepareSail";

/** Integrate way made good only during the turn. The continuous extension
 * and both steady rays can then be read in any film order. */
export function prepareSailReader(plan: prepareSail.IPlan) {
  const { placement, first, last, turn, start, end, rise, trim, boom } = plan;
  const place = placement && Rigid.prepareCompose(placement);
  const attitude = Q.prepareFromEuler();
  const before = way(first);
  const after = turn ? way(last) : before;
  function frame(state: prepareSail.IState, x: number, z: number,
    travels?: Record<string, number>): IAutoMovieRigidTransform {
    if (travels && boom !== undefined) travels[boom] = state.boom;
    const local = {
      position: { x, y: rise, z },
      rotation: attitude({
        x: -trim,
        y: state.heading,
        z: state.heel,
        order: "YXZ",
      }),
    };
    return place ? place(local) : local;
  }
  function straight(
    t: number,
    travels?: Record<string, number>,
  ): IAutoMovieRigidTransform {
    const dt = Math.max(start, Math.min(t, end)) - start;
    return frame(first, before[0]! * dt, before[1]! * dt, travels);
  }
  if (!turn) return straight;
  const { start: helm, finish, peak, travel, ramp, fraction } = turn;
  function state(t: number): prepareSail.IState {
    const dt = t - helm, left = finish - t;
    const distance = Math.abs(travel);
    const progress = t === plan.crossing
      ? fraction
      : dt < ramp
        ? peak * dt ** 2 / (2 * ramp * distance)
        : left < ramp
          ? 1 - peak * left ** 2 / (2 * ramp * distance)
          : peak * (dt - ramp / 2) / distance;
    const enter = progress < fraction;
    const side = enter ? first : last;
    const weight = enter
      ? 1 - progress / fraction
      : (progress - fraction) / (1 - fraction);
    return {
      heading: first.heading + travel * progress,
      speed: first.speed + (last.speed - first.speed) * progress,
      leeway: side.leeway * weight,
      heel: side.heel * weight,
      boom: side.boom * weight,
    };
  }
  const integrated = Trajectory.integrate({
    f: (t: number) => ({ dx: way(state(t)) }),
    x0: before.map((v) => v * (helm - start)),
    start: helm,
    end: finish,
    tolerance: { relative: 0, absolute: Tolerance.FILM_REFINEMENT, blocks: [2] },
  });
  if (!integrated.success) return null;
  const path = integrated.value;
  const done = path.at(finish).x;
  return (
    t: number,
    travels?: Record<string, number>,
  ): IAutoMovieRigidTransform => {
    if (t <= helm) return straight(t, travels);
    if (t >= finish) {
      const dt = Math.min(end, t) - finish;
      return frame(
        last,
        done[0]! + after[0]! * dt,
        done[1]! + after[1]! * dt,
        travels,
      );
    }
    const { x } = path.at(t);
    return frame(state(t), x[0]!, x[1]!, travels);
  };
}

function way(state: prepareSail.IState): number[] {
  const yaw = state.heading * Q.DEG2RAD;
  const drift = state.speed * Math.tan(state.leeway);
  return [
    state.speed * Math.sin(yaw) + drift * Math.cos(yaw),
    state.speed * Math.cos(yaw) - drift * Math.sin(yaw),
  ];
}
