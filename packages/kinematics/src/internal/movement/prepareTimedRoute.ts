import {
  AutoMovieGeometrySpatialPath as Path,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieMotionTrajectory as Trajectory,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { pchipSlopes } from "./pchipSlopes";
import { timedPoint } from "./timedPoint";

export function prepareTimedRoute(
  points: readonly Trajectory.ISample[],
): IRoute | null {
  if (points.length < 2 || points.some(({ x, y = 0, z, time }, i) =>
    ![x, y, z, time].every(Number.isFinite) || (i > 0 && time <= points[i - 1]!.time))) return null;
  const x: number[] = pchipSlopes(points, "x");
  const y: number[] = pchipSlopes(points, "y");
  const z: number[] = pchipSlopes(points, "z");
  const legs: IRoute.ILeg[] = [];
  let heading: number = Math.atan2(x[0]!, z[0]!);
  for (let i: number = 1; i < points.length; ++i) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const dt: number = b.time - a.time;
    const origin = { x: a.x, y: a.y ?? 0, z: a.z };
    const target = { x: b.x, y: b.y ?? 0, z: b.z };
    const delta: IAutoMovieVector3 = V.subtract(target, origin);
    if (![dt, delta.x, delta.y, delta.z].every(Number.isFinite)) return null;
    const linear = V.scale({ x: x[i - 1]!, y: y[i - 1]!, z: z[i - 1]! }, dt);
    const terminal = V.scale({ x: x[i]!, y: y[i]!, z: z[i]! }, dt);
    // A cusp with no horizontal tangent does not define a driving direction.
    if (
      !(Math.hypot(linear.x, linear.z) > 0 &&
      Math.hypot(terminal.x, terminal.z) > 0)
    )
      return null;
    const cubic = V.subtract(V.add(linear, terminal), V.scale(delta, 2));
    const quadratic = V.subtract(V.subtract(delta, linear), cubic);
    if (
      ![linear, terminal, cubic, quadratic].every((v) => Number.isFinite(Math.hypot(v.x, v.y, v.z)))
    )
      return null;
    const knots = Path.arcParameters({
      a: origin,
      b: target,
      linear,
      quadratic,
      cubic,
      tilt: 0,
      endTilt: 0,
    });
    if (!knots) return null;
    const distances: number[] = [0];
    const profile: IRoute.ICubic = {
      type: "cubic",
      target,
      linear,
      quadratic,
      cubic,
      knots,
      distances,
    };
    let previous: IAutoMovieVector3 = origin;
    let length: number = 0;
    for (let j: number = 1; j < knots.length; ++j) {
      const point = timedPoint(origin, profile, knots[j]!);
      length += V.length(V.subtract(point, previous));
      distances.push(length);
      previous = point;
    }
    if (!(length > 0 && length <= Number.MAX_VALUE)) return null;
    legs.push({
      origin,
      start: a.time,
      end: b.time,
      length,
      yaw: heading,
      curvature: 0,
      grade: 0,
      reverse: false,
      profile,
    });
    const change: number = Math.atan2(terminal.x, terminal.z) - heading;
    heading += Math.atan2(Math.sin(change), Math.cos(change));
  }
  return { start: points[0]!.time, end: points[points.length - 1]!.time, legs };
}
