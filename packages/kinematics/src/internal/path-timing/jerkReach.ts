import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Greatest speed reached over a distance `way` from speed `from` under acceleration limit
 * `pull` and optional jerk limit `jerk`, in closed form.
 *
 * Without a jerk limit `v = sqrt(from^2 + 2 * pull * way)`. With a finite jerk limit,
 * let `D = pull^2 / jerk` be the speed gain where acceleration first saturates:
 * - For `way <= (2 * from + D) * pull / jerk` (triangular acceleration), `s = sqrt(d)`
 *   solves the depressed cubic `s^3 + 2 * from * s = way * sqrt(jerk)` via Cardano's formula
 *   written in cancellation-free rationalized form.
 * - For larger `way` (trapezoidal acceleration), `d` solves the quadratic
 *   `d^2 + (D + 2 * from) * d + (2 * from * D - 2 * way * pull) = 0` in rationalized form.
 */
export function jerkReach(
  from: number,
  way: number,
  pull: number,
  jerk: number | null,
): number {
  if (way <= 0 || pull <= 0) return from;
  if (jerk === null || jerk === Infinity)
    return Math.sqrt(from * from + 2 * pull * way);
  if (jerk <= 0) return from;
  const dSat: number = (pull * pull) / jerk;
  const wCrit: number = ((2 * from + dSat) * pull) / jerk;
  if (way <= wCrit) {
    const q: number = (2 * from) / 3;
    const r: number = (way * Math.sqrt(jerk)) / 2;
    const u: number = AutoMovieGeometryMath.pow(
      r + Math.sqrt(r * r + q * q * q),
      1 / 3,
    );
    if (u === 0) return from;
    const qOverU: number = q / u;
    const s: number = (2 * r) / (u * u + q + qOverU * qOverU);
    return from + s * s;
  }
  const diff: number = dSat - 2 * from;
  const d: number =
    (4 * (way * pull - from * dSat)) /
    (dSat + 2 * from + Math.sqrt(diff * diff + 8 * way * pull));
  return from + d;
}
