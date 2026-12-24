import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieProjectileState as State,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IFlightBody } from "./IFlightBody";
import type { ITrajectory } from "./ITrajectory";
import type { collectFixedPropObstacles } from "./collectFixedPropObstacles";

/**
 * Find the earliest contact between a flying sphere trajectory and any
 * stationary fixed prop solid over `[start, limit]`.
 */
export function firstPropHit(
  obstacles: readonly collectFixedPropObstacles.IObstacle[],
  launchedProp: string,
  sphere: NonNullable<IFlightBody["sphere"]>,
  trajectory: ITrajectory,
  start: number,
  limit: number,
): firstPropHit.IHit | null {
  if (!obstacles.length || limit <= start) return null;
  const { radius, centre } = sphere;
  const hasOffset = centre.x !== 0 || centre.y !== 0 || centre.z !== 0;
  function centerAt(t: number): Vector {
    const state = trajectory.read({
      filmSecond: t,
      side: t === start ? "right" : "left",
    });
    return hasOffset && state.rotation
      ? V.add(state.position, Q.rotateVector(state.rotation, centre))
      : state.position;
  }
  const duration = limit - start;
  const steps = Math.max(1, Math.ceil(duration / 0.008));
  const dt = duration / steps;
  // Exact parabolic chord sag upper bound on [ta, tb]: 1/8 * g * dt^2.
  const sag = 0.125 * Gravity.STANDARD * dt * dt;
  const margin = radius + sag;
  const times = new Array<number>(steps + 1);
  const points = new Array<Vector>(steps + 1);
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i <= steps; ++i) {
    const t = i === steps ? limit : start + i * dt;
    const p = centerAt(t);
    times[i] = t;
    points[i] = p;
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  }
  minX -= margin;
  minY -= margin;
  minZ -= margin;
  maxX += margin;
  maxY += margin;
  maxZ += margin;

  let earliest: firstPropHit.IHit | null = null;
  for (let o = 0; o < obstacles.length; ++o) {
    const obstacle = obstacles[o]!;
    if (obstacle.id === launchedProp) continue;
    for (let s = 0; s < obstacle.solids.length; ++s) {
      const solid = obstacle.solids[s]!;
      const b = solid.bounds;
      if (
        b.max.x < minX ||
        b.min.x > maxX ||
        b.max.y < minY ||
        b.min.y > maxY ||
        b.max.z < minZ ||
        b.min.z > maxZ
      )
        continue;
      const hitLimit = earliest ? earliest.time : limit;
      for (let i = 0; i < steps; ++i) {
        const ta = times[i]!;
        if (ta >= hitLimit) break;
        const tb = times[i + 1]!;
        const pa = points[i]!;
        const pb = points[i + 1]!;
        const seg = solid.nearest(obstacle.frame, pa, pb);
        if (seg.distance > margin) continue;
        const da = solid.nearest(obstacle.frame, pa, pa);
        let tHit: number | undefined;
        if (da.distance <= radius) {
          tHit = ta;
        } else {
          const db = solid.nearest(obstacle.frame, pb, pb);
          if (db.distance <= radius) {
            let lo = ta;
            let hi = tb;
            for (let iter = 0; iter < 52; ++iter) {
              const mid = 0.5 * (lo + hi);
              if (mid <= lo || mid >= hi) break;
              const pm = centerAt(mid);
              if (solid.nearest(obstacle.frame, pm, pm).distance <= radius)
                hi = mid;
              else lo = mid;
            }
            tHit = hi;
          } else {
            // Check interior grazing touch via binary subdivision on [ta, tb].
            const stack: [number, number, number][] = [[ta, tb, 0]];
            let bestHit: number | undefined;
            while (stack.length) {
              const [a, c, depth] = stack.pop()!;
              if (bestHit !== undefined && a >= bestHit) continue;
              const m = 0.5 * (a + c);
              if (depth >= 14 || m <= a || m >= c) continue;
              const pm = centerAt(m);
              if (solid.nearest(obstacle.frame, pm, pm).distance <= radius) {
                let lo = a;
                let hi = m;
                for (let iter = 0; iter < 52; ++iter) {
                  const mid = 0.5 * (lo + hi);
                  if (mid <= lo || mid >= hi) break;
                  const pMid = centerAt(mid);
                  if (
                    solid.nearest(obstacle.frame, pMid, pMid).distance <=
                    radius
                  )
                    hi = mid;
                  else lo = mid;
                }
                if (bestHit === undefined || hi < bestHit) bestHit = hi;
              } else {
                const subDt = m - a;
                const subMargin = radius +
                  0.125 * Gravity.STANDARD * subDt * subDt;
                const pA = centerAt(a);
                const pC = centerAt(c);
                if (solid.nearest(obstacle.frame, pm, pC).distance <= subMargin)
                  stack.push([m, c, depth + 1]);
                if (solid.nearest(obstacle.frame, pA, pm).distance <= subMargin)
                  stack.push([a, m, depth + 1]);
              }
            }
            tHit = bestHit;
          }
        }
        if (tHit !== undefined && (earliest === null || tHit < earliest.time)) {
          const state = trajectory.read({ filmSecond: tHit, side: "left" });
          const cHit = hasOffset && state.rotation
            ? V.add(state.position, Q.rotateVector(state.rotation, centre))
            : state.position;
          const res = solid.nearest(obstacle.frame, cHit, cHit);
          earliest = {
            target: obstacle.id,
            time: tHit,
            point: res.point,
            normal: res.normal,
            state,
          };
          break;
        }
      }
    }
  }
  return earliest;
}

export namespace firstPropHit {
  export interface IHit {
    readonly target: string;
    readonly time: number;
    readonly point: Vector;
    readonly normal: Vector;
    readonly state: State;
  }
}
