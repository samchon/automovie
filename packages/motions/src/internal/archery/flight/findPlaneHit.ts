import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArcheryFlightImpactCandidate } from "./IArcheryFlightImpactCandidate";
import type { IArcheryFlightPlaneTarget } from "./IArcheryFlightPlaneTarget";

/**
 * Find the earliest incoming crossing of the tip parabola `tip0 + v0 t + ½ g t²`
 * against a fixed plane or circular disc over `(0, duration]` in exact closed form.
 */
export function findPlaneHit(
  tip0: IAutoMovieVector3,
  v0: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
  duration: number,
  target: IArcheryFlightPlaneTarget,
): IArcheryFlightImpactCandidate | null {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    target.normal,
  );
  const a: number = 0.5 * AutoMovieEngineVector3.dot(gravity, normal);
  const b: number = AutoMovieEngineVector3.dot(v0, normal);
  const c: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(tip0, target.point),
    normal,
  );

  const roots: number[] = [];
  if (Math.abs(a) <= 1e-12) {
    if (Math.abs(b) > 1e-12) roots.push(-c / b);
  } else {
    const disc: number = b * b - 4 * a * c;
    if (disc >= 0) {
      const root: number = Math.sqrt(disc);
      const t1: number = (-b - root) / (2 * a);
      const t2: number = (-b + root) / (2 * a);
      if (t1 <= t2) {
        roots.push(t1, t2);
      } else {
        roots.push(t2, t1);
      }
    }
  }

  for (const t of roots) {
    if (t <= 0 || t > duration) continue;
    const vn: number = b + 2 * a * t;
    if (vn >= 0) continue;
    const point: IAutoMovieVector3 = {
      x: tip0.x + v0.x * t + 0.5 * gravity.x * t * t,
      y: tip0.y + v0.y * t + 0.5 * gravity.y * t * t,
      z: tip0.z + v0.z * t + 0.5 * gravity.z * t * t,
    };
    if (target.radius !== undefined) {
      const distSq: number =
        (point.x - target.point.x) ** 2 +
        (point.y - target.point.y) ** 2 +
        (point.z - target.point.z) ** 2;
      if (distSq > target.radius * target.radius) continue;
    }
    return {
      id: target.id,
      elapsed: t,
      point,
      normal,
    };
  }
  return null;
}
