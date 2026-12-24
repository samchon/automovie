import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieMotionTrajectory as Trajectory,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { prepareTimedRoute } from "./prepareTimedRoute";
import { routePoint } from "./routePoint";
import { routeProfile } from "./routeProfile";

export function prepareRoute(
  source: Trajectory.ITrajectory | Trajectory.ITimed,
): IRoute | null {
  if (source.kind === "timed") return prepareTimedRoute(source.samples);
  const { cruise, speeds, time = 0, start, acceleration, deceleration } = source;
  if (!(cruise > 0) || !source.legs.length || source.transition !== undefined ||
      source.jerk !== undefined || (speeds &&
        (speeds.length !== source.legs.length ||
        source.endSpeed !== undefined)) ||
      (acceleration !== undefined && !(acceleration > 0)) ||
      (deceleration !== undefined && !(deceleration > 0)) ||
      ![time, cruise, start.x, start.z, start.heading, acceleration ?? 0, deceleration ?? 0].every(Number.isFinite)) return null;
  const legs: IRoute.ILeg[] = [];
  let cursor: number = time;
  let origin: IAutoMovieVector3 = { x: start.x, y: 0, z: start.z };
  let yaw: number = start.heading * Q.DEG2RAD;
  let initial: number = source.startSpeed ?? 0;
  for (const [i, leg] of source.legs.entries()) {
    const { reverse = false, rise = 0, pause = 0 } = leg;
    if (leg.kind === "clothoid" || (leg.kind === "turn" &&
      !(leg.radius >
      0)))
      return null;
    const turn: number = leg.kind === "turn" ? leg.angle * Q.DEG2RAD : 0;
    const run: number = leg.kind === "turn"
      ? Math.abs(turn) * leg.radius
      : leg.length;
    const length: number = Math.hypot(run, rise);
    const last: boolean = i === source.legs.length - 1;
    const final: number = speeds
      ? speeds[i]!
      : last
        ? (source.endSpeed ?? 0)
        : cruise;
    if (!(run > 0 && length <= Number.MAX_VALUE) ||
        (leg.pause !== undefined && (!(pause > 0) || last || final !== 0)) ||
        (i > 0 &&
          legs[i -
          1]!.reverse !== reverse &&
          initial !== 0)) return null;
    const profile = routeProfile(source, length, initial, final);
    if (!profile) return null;
    const { peak, ramp, brake } = profile;
    const flat: number = Math.max(
      0,
      length - (initial + peak) / 2 * ramp - (final + peak) / 2 * brake,
    );
    const end: number = cursor + (ramp + flat / peak + brake);
    if (
      !(end > cursor &&
      end + pause <= Number.MAX_VALUE) ||
      (pause > 0 &&
      end + pause === end)
    )
      return null;
    const span: IRoute.ILeg = {
      start: cursor,
      end,
      origin,
      length,
      yaw,
      reverse,
      curvature: turn / run,
      grade: Math.atan2(rise, run),
      profile,
    };
    legs.push(span);
    origin = routePoint(span, length);
    yaw += turn;
    if (
      ![origin.x, origin.y, origin.z, yaw, span.curvature].every(Number.isFinite)
    )
      return null;
    cursor = end + pause;
    initial = final;
  }
  return { start: time, end: cursor, legs };
}
