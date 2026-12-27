import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryPchip64,
} from "@automovie/geometry";
import type { IAutoMovieResolvedPart, IAutoMovieResolvedPose } from "@automovie/interface";

import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * A nearly straight contact chain can return a singular joint rate even
 * though all three poses lie inside the joint stops. At an interior knot
 * only, use the two secants when its Hermite tangent actually drives the
 * joint past a stop. Check adjacent candidates together since either
 * original tangent can still break their shared interval. Both sides
 * take the same rate at each knot. The contact and all
 * intervening poses still have to pass the ordinary movement check.
 */
export function boundContactRates(
  timed: ITimed,
  { body, coordinates }: IAutoMovieResolvedPart.IUnknown,
  knots: readonly ISolvedKnot[],
): readonly ISolvedKnot[] {
  if (knots.length < 3) return knots;
  const { staging, reads, schedule } = timed;
  const { id, rig } = staging.bodies[body]!;
  const poses = knots.map(({ pose }) => pose.bodies.find((one) => one.body === body));
  let changed: ISolvedKnot[] | undefined;
  const terms = new Float64Array(4);
  const extent = (h: number, a: number, u: number, b: number, w: number) => {
    Cubic.writeCubicPiece(terms, 0, h, a, u, b, w);
    return Cubic.cubicRange(terms, 0, 0, h);
  };
  for (const axis of coordinates) {
    const { least, most, unit } = rig.coordinates[axis]!;
    if (unit !== "deg" || !Number.isFinite(most - least)) continue;
    let candidates: Map<number, number> | undefined;
    const crosses = (h: number, a: number, u: number, b: number, w: number, allowed = 0) => {
      const range = extent(h, a, u, b, w);
      return !(range.least >= least - allowed && range.greatest <= most + allowed);
    };
    for (let i = 1; i + 1 < knots.length; ++i) {
      const knot = knots[i]!;
      const pose = poses[i];
      if (knot.before || !pose?.rates || !pose.rates[axis]) continue;
      const at = pose.values[axis]!;
      const v = pose.rates[axis]!;
      const left = knot.second - knots[i - 1]!.second;
      const right = knots[i + 1]!.second - knot.second;
      // The tangent controls are in the convex hull of a cubic's
      // Bernstein control polygon. Test the actual range only on escape.
      const outside = (q: number) => q < least || q > most;
      if (outside(at) || !(left > 0 && right > 0) ||
        (!outside(at - left * v / 3) && !outside(at + right * v / 3))) continue;
      const prior = poses[i - 1];
      const next = knots[i + 1]!.before?.bodies.find((one) => one.body === body) ?? poses[i + 1];
      if (!prior?.rates || !next?.rates) continue;
      const from = prior.values[axis]!;
      const to = next.values[axis]!;
      if (outside(from) || outside(to)) continue;
      const tolerance = coordinateTolerance(rig, axis, staging.staging.tolerance);
      const u = prior.rates[axis]!;
      const w = next.rates[axis]!;
      if (!crosses(left, from, u, at, v, tolerance) && !crosses(right, at, v, to, w, tolerance)) continue;
      const limits = coordinateLimits(id, rig, axis);
      if (limits.speed || limits.acceleration ||
        rig.coordinates.some(({ by }, index) => by && (index === axis || by.coordinate === axis)) ||
        rig.couplings.some((one) => couplingCoordinates(rig, one).includes(axis))) continue;
      let held = false;
      const fixed = reads.bodies[body]!.coordinates[axis]!.some((index) => {
        const one = staging.statements[index]!;
        const time = statementInterval(one, schedule);
        if (!time || knot.second < time.start || knot.second > time.end) return false;
        if (one.statement.type === "condition") return false;
        if (one.statement.type === "relation" && time.start < knot.second && knot.second < time.end) {
          held = true;
          return false;
        }
        if (one.statement.type !== "keys") return true;
        let use = 0;
        return one.statement.keys.some((key, k) => key.values.some((value) => {
          const named = one.coordinates[use++]!.coordinates.includes(axis);
          return named && schedule.seconds[one.moments[k]!] === knot.second && value.rate !== undefined;
        }));
      });
      if (!held || fixed) continue;
      const rate = AutoMovieGeometryPchip64.fromSecants(
        [left, right], [(at - from) / left, (to - at) / right],
      )[1]!;
      if (!Number.isFinite(rate)) continue;
      (candidates ??= new Map()).set(i, rate);
    }
    if (!candidates) continue;
    for (const first of candidates.keys()) {
      if (candidates.has(first - 1)) continue;
      let last = first;
      while (candidates.has(last + 1)) ++last;
      // A fixed rate at a release can break the last interval on its own.
      // Keep it and its finding. Repair the interior only when every inner
      // gap fits and neither signed excess grows at either outside edge.
      let fits = true;
      let repaired = false;
      for (let i = first - 1; i <= last; ++i) {
        const left = poses[i]!;
        const right = (knots[i + 1]!.before?.bodies.find((one) => one.body === body) ?? poses[i + 1])!;
        const h = knots[i + 1]!.second - knots[i]!.second;
        const a = left.values[axis]!;
        const b = right.values[axis]!;
        const u = left.rates![axis]!;
        const w = right.rates![axis]!;
        const after = extent(h, a, candidates.get(i) ?? u, b, candidates.get(i + 1) ?? w);
        if (after.least >= least && after.greatest <= most) {
          repaired ||= crosses(h, a, u, b, w);
          continue;
        }
        const before = extent(h, a, u, b, w);
        if (first === last || (i >= first && i < last) ||
          !Number.isFinite(after.least) || !Number.isFinite(after.greatest) ||
          !(after.least >= Math.min(least, before.least) &&
            after.greatest <= Math.max(most, before.greatest))) {
          fits = false;
          break;
        }
      }
      if (!fits || !repaired) continue;
      changed ??= [...knots];
      for (let i = first; i <= last; ++i) {
        const was = changed[i]!;
        const bodies = was.pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
          if (one.body !== body) return one;
          const rates = one.rates!.slice();
          rates[axis] = candidates!.get(i)!;
          return { ...one, rates };
        });
        changed[i] = { ...was, pose: { ...was.pose, bodies } };
      }
    }
  }
  return changed ?? knots;
}
