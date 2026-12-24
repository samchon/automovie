import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Numeric,
  AutoMovieGeometryQuaternion as R,
} from "@automovie/geometry";
import type { IAutoMovieMotionCoursePlaning } from "@automovie/interface";

/**
 * Savitsky's hard-chine lift, longitudinal moment and porpoising envelope.
 * Preserve the empirical range and root widths of Core sailPlane (1c4241bff8).
 * @see https://doi.org/10.5957/mt1.1964.1.4.71
 */
export function preparePlaning(course: IAutoMovieMotionCoursePlaning) {
  const { mass, beam, centre, speed, draft, deadrise, density = 1000 } = course;
  if (![mass, beam, centre, speed, density].every((x) => x > 0 && Number.isFinite(x)) ||
      !(draft >= 0 &&
        Number.isFinite(draft) &&
        deadrise >= 0 &&
        deadrise <= 60)) return null;
  const froude = speed / Math.sqrt(Gravity.STANDARD * beam);
  if (!(froude > 0.6 && froude < 13)) return null;
  const arm = (ratio: number): number =>
    ratio *
      beam *
      (0.75 -
      ratio ** 2 / (5.21 * froude ** 2 +
      2.39 * ratio ** 2));
  if (centre >= arm(4)) return null;
  const ratio = Numeric.bracketedRootSearch(
    (r) => arm(r) - centre,
    0,
    4,
    1e-10,
  ).value;
  if (typeof ratio !== "number") return null;
  const lift = mass * Gravity.STANDARD /
    (0.5 *
    density *
    speed ** 2 *
    beam ** 2);
  const correction = 0.0065 * deadrise;
  const flat = correction === 0 ? lift : Numeric.bracketedRootSearch(
    (c) => c - correction * Binary.powBinary64(c, 0.6) - lift,
    lift, 2 * lift + Binary.powBinary64(2 * correction, 2.5), 1e-12,
  ).value;
  if (typeof flat !== "number") return null;
  const trim = Binary.powBinary64(flat /
    (0.012 * Math.sqrt(ratio) + 0.0055 * Binary.powBinary64(ratio, 2.5) / froude ** 2), 1 / 1.1);
  const x = Math.sqrt(lift / 2);
  if (deadrise <= 20 && x >= 0.13 && x <= 0.3) {
    const a = ((-376.37 * x + 329.74) * x - 38.485) * x + 1.3415;
    const b = ((-356.05 * x + 314.36) * x - 41.674) * x + 3.5786;
    const c = ((-254.51 * x + 239.65) * x - 23.936) * x + 3.0195;
    const u = deadrise / 10;
    if (
      trim >
      a * (u -
      1) * (u -
      2) / 2 - b * u * (u -
      2) + c * u * (u -
      1) / 2
    )
      return null;
  }
  if (!(trim > 0 && trim < 90)) return null;
  const pitch = trim * R.DEG2RAD;
  const wetted = beam *
    (ratio +
    Math.tan(deadrise * R.DEG2RAD) / (4 *
    Math.tan(pitch)));
  return { trim, rise: draft + (centre - wetted) * Math.sin(pitch) };
}
