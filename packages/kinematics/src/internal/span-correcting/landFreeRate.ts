import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ITrackLimits } from "../approach-laying/ITrackLimits";
import { countPassed } from "../approach-laying/countPassed";
import { readTerm } from "../approach-laying/readTerm";
import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Arrive at a new bearing from a free interval. The outgoing contact
 * rate belongs to the other side. With the departure rate fixed and
 * the arrival rate free, the minimum squared acceleration cubic ends
 * with zero acceleration, hence 2v + u = 3 (b - a) / h.
 *
 * Only an inferred tangent at an actual key can yield here. An approach,
 * an intervening target or a prescribed rate keeps the solved curve.
 */
export function landFreeRate(
  { staging, schedule, reads }: ITimed,
  body: number,
  axis: number,
  sum: IAutoMovieStagedCurve,
  limits: ITrackLimits,
): IAutoMovieStagedCurve | null {
  if (sum.times.length !== 2 || limits.speed !== Infinity || limits.acceleration !== Infinity)
    return null;
  const start = sum.times[0]!;
  const end = sum.times[1]!;
  let landing = false;
  let keyed = false;
  for (const number of reads.bodies[body]!.coordinates[axis]!) {
    const one = staging.statements[number]!;
    const time = statementInterval(one, schedule);
    if (!time || time.end <= start || time.start > end) continue;
    const { statement } = one;
    if (statement.type === "condition") continue;
    if (statement.type === "relation") {
      if (time.start !== end || statement.begin !== undefined) return null;
      landing = true;
    } else if (statement.type === "keys" && one.bodies[0] === body) {
      let use = 0;
      for (const [i, key] of statement.keys.entries()) {
        const at = schedule.seconds[one.moments[i]!]!;
        for (const value of key.values) {
          const active = one.coordinates[use++]!.coordinates.includes(axis);
          if (!active || at <= start || at > end) continue;
          if (at !== end || value.rate !== undefined) return null;
          keyed = true;
        }
      }
    } else return null;
  }
  if (!landing || !keyed) return null;
  const [a, u] = readTerm(sum, start, "right");
  const [b, v] = readTerm(sum, end, "left");
  const h = end - start;
  const rate = (3 * (b - a) / h - u) / 2;
  if (!Number.isFinite(rate) || rate === v) return null;
  const coefficients = new Float64Array(4);
  Cubic.writeCubicPiece(coefficients, 0, h, a, u, b, rate);
  const next = { ...sum, coefficients };
  return countPassed(next, limits, 0) === 0 ? next : null;
}
