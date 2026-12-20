import { AutoMovieGeometryGravity, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionTravelLever } from "@automovie/interface";
import { AutoMoviePhysicsTrajectory as Trajectory } from "@automovie/physics";

import type { IEntityClock } from "./IEntityClock";

/** Integrate the loaded beam only up to its first launch angle. */
export function prepareLever(
  { start, long, short, mass, cocked, release }: IAutoMovieMotionTravelLever,
  until?: number,
): IEntityClock.IMove | null {
  const a: number = long.length;
  const b: number = short.length;
  if (![a, b, long.load, short.load, mass].every((n) => n > 0 && Number.isFinite(n)) ||
      !(cocked >= 0 && cocked < 90 && release > -cocked && release < 90)) return null;
  // Integrate x and x² against uniform beam density on [-b,a].
  // The two end masses contribute point moments. Gravity's arm is x cos(theta).
  const moment: number = short.load * b - long.load * a - mass * (a - b) / 2;
  const inertia: number = short.load * b ** 2 + long.load * a ** 2 + mass * (a ** 2 - a * b + b ** 2) / 3;
  const gain: number = AutoMovieGeometryGravity.STANDARD * moment / inertia;
  const from: number = -cocked * Q.DEG2RAD;
  const to: number = release * Q.DEG2RAD;
  if (!(gain > 0 && Number.isFinite(gain))) return null;
  const lower: number = gain * Math.min(Math.cos(from), Math.cos(to));
  const end: number = Math.min(Math.sqrt(2 * (to - from) / lower), (until ?? Infinity) - start);
  if (!(end > 0 && Number.isFinite(end))) return null;
  const trajectory = Trajectory.integrate({
    start: 0, end, x0: [from, 0],
    f: (_, x) => ({ dx: [x[1]!, gain * Math.cos(x[0]!)] }),
    events: [{ direction: "rising", g: (_, x) => x[0]! - to }],
  }).value;
  if (trajectory.stopped === undefined || !(start + trajectory.end > start)) return null;
  return { start, end: start + trajectory.end, from: -cocked, to: release, shape: {
    type: "lever",
    at(seconds) {
      const [angle, rate] = trajectory.at(seconds).x;
      return { value: angle! / Q.DEG2RAD, rate: rate! / Q.DEG2RAD,
        acceleration: gain * Math.cos(angle!) / Q.DEG2RAD };
    },
  } };
}
