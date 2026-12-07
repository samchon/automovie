import type { IAutoMovieVector3 } from "@automovie/interface";

import { ARC as MANOEUVRE_WHEEL_ARC } from "./manoeuvre-wheel/ARC";

/**
 * A way about a pivot from one point to another: the radius and the angle each
 * changed evenly, a point every `ARC` degrees.
 */
export function wheelArc(
  centre: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3[] {
  const r0: number = Math.hypot(from.x - centre.x, from.z - centre.z);
  const r1: number = Math.hypot(to.x - centre.x, to.z - centre.z);
  if (r0 < 1e-6 || r1 < 1e-6) return [from, to];
  const a0: number = Math.atan2(from.x - centre.x, from.z - centre.z);
  const a1: number = Math.atan2(to.x - centre.x, to.z - centre.z);
  const sweep: number =
    ((((a1 - a0 + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
    Math.PI;
  const count: number = Math.max(
    1,
    Math.ceil(Math.abs(sweep) / ((MANOEUVRE_WHEEL_ARC * Math.PI) / 180)),
  );
  const out: IAutoMovieVector3[] = [from];
  for (let k: number = 1; k < count; ++k) {
    const u: number = k / count;
    const r: number = r0 + (r1 - r0) * u;
    const a: number = a0 + sweep * u;
    out.push({
      x: centre.x + r * Math.sin(a),
      y: 0,
      z: centre.z + r * Math.cos(a),
    });
  }
  out.push(to);
  return out;
}
