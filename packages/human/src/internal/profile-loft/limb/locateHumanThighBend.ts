import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Share of the descent where the two quadratics meet, before applying the wall of the other thigh. */
export function locateHumanThighBend(
  change: AutoMovieVector3Tuple, leave: AutoMovieVector3Tuple, reach: AutoMovieVector3Tuple, held: number,
): number {
  // Across the bone let D be the tangent change and M the displacement beyond
  // the mean tangent. At a join b the second derivatives are D + 2M/b and
  // D - 2M/(1-b). Equal lengths give (D.M)b(1-b) = (M.M)(2b-1).
  // Solving for 2b-1 avoids subtracting almost equal lengths near halfway.
  const x: number = change[0] - (leave[0] + reach[0]) / 2;
  const z: number = change[2] - (leave[2] + reach[2]) / 2;
  const twice: number = 2 * (x * x + z * z);
  const dot: number = x * (reach[0] - leave[0]) + z * (reach[2] - leave[2]);
  const offset: number = twice > 0
    ? dot / (Math.sqrt(twice * twice + dot * dot) + twice)
    : 0;
  const free: number = Math.min(1 - CLOSE, Math.max(CLOSE, (1 + offset) / 2));
  // Behind, the seat stays full longer where the bands hold it.
  if (held === 0) return free;
  const down = change[1];
  const fold = down === 0
    ? 0.5
    : 1 - Math.min(0.5, Math.max(CLOSE, 2 * TIGHT * AutoMovieGeometrySolidVector.norm([change[0], 0, change[2]]) / (down * down)));
  return free + held * (fold - free);
}
/** ESTIMATE: each side of the turn spans at least this share of the distance from seat to fold. */
const CLOSE: number = 0.35;

/** ESTIMATE: radius in millimetres of the turn where bands hold the back of the thigh, rounding the lower buttock without a horizontal shelf. */
const TIGHT: number = 46;
