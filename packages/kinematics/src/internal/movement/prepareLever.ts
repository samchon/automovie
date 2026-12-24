import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type { IAutoMovieMotionTravelLever } from "@automovie/interface";

import type { IAmplitude } from "../pendulum/IAmplitude";
import { prepareAmplitude } from "../pendulum/prepareAmplitude";
import { reachAmplitude } from "../pendulum/reachAmplitude";
import type { IEntityClock } from "./IEntityClock";

/** Swing the loaded beam from rest to its launch angle. */
export function prepareLever(
  { start, long, short, mass, cocked, release }: IAutoMovieMotionTravelLever,
  until?: number,
): IEntityClock.IMove | null {
  const a: number = long.length;
  const b: number = short.length;
  if (![a, b, long.load, short.load, mass].every((n) => n > 0 && Number.isFinite(n)) ||
      !(cocked >= 0 &&
        cocked < 90 &&
        release > -cocked &&
        release < 90)) return null;
  // Integrate x and x² against uniform beam density on [-b,a].
  // The two end masses contribute point moments. Gravity's arm is x cos(theta).
  const moment: number = short.load * b - long.load * a - mass * (a - b) / 2;
  const inertia: number = short.load * b ** 2 +
    long.load * a ** 2 +
    mass * (a ** 2 - a * b +
    b ** 2) / 3;
  const gain: number = AutoMovieGeometryGravity.STANDARD * moment / inertia;
  if (!(gain > 0 && Number.isFinite(gain))) return null;
  // The heavy arm hangs at the bottom, so half its angle from there runs from rest to the launch.
  const rest: number = (90 + cocked) / 2 * Q.DEG2RAD;
  const launch: number = (90 - release) / 2 * Q.DEG2RAD;
  const pace: number = Math.sqrt(gain);
  const share: number = Math.cos(rest);
  const amplitude: IAmplitude = prepareAmplitude(share);
  const end: number = start +
    reachAmplitude(amplitude, Math.acos(Math.tan(launch) / Math.tan(rest))) / pace;
  if (!(end > start && end <= (until ?? Infinity))) return null;
  return {
    start,
    end,
    from: -cocked,
    to: release,
    shape: { type: "lever", pace, share, amplitude },
  };
}
