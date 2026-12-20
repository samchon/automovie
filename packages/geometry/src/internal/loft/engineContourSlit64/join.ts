import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { add } from "../../curve/engineCurveMath64/add";
import { scale } from "../../curve/engineCurveMath64/scale";
import { sub } from "../../curve/engineCurveMath64/sub";
import { closest } from "./closest";

/**
 * Open two oriented loops along their closest segment-to-segment slit.
 *
 * Each edge pair offers its four endpoint projections and, when both lie
 * inside, the interior pair of the two lines' common perpendicular. A slit
 * inside an edge inserts one point, reported through `inserted`.
 */
export function join(
  a: AutoMovieVector3Tuple[],
  b: AutoMovieVector3Tuple[],
  inserted: (
    p: AutoMovieVector3Tuple,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ) => void,
): AutoMovieVector3Tuple[] {
  let ai: number = 0,
    bi: number = 0,
    ta: number = 0,
    tb: number = 0,
    best: number = Infinity;
  function accept(i: number, j: number, u: number, v: number): void {
    const p: AutoMovieVector3Tuple = add(
      a[i],
      scale(sub(a[(i + 1) % a.length], a[i]), u),
    );
    const q: AutoMovieVector3Tuple = add(
      b[j],
      scale(sub(b[(j + 1) % b.length], b[j]), v),
    );
    const d: number = AutoMovieGeometrySolidVector.distance(p, q);
    if (d < best) {
      best = d;
      ai = i;
      bi = j;
      ta = u;
      tb = v;
    }
  }
  for (let i: number = 0; i < a.length; i++)
    for (let j: number = 0; j < b.length; j++) {
      const an: AutoMovieVector3Tuple = a[(i + 1) % a.length],
        bn: AutoMovieVector3Tuple = b[(j + 1) % b.length];
      accept(i, j, 0, closest(a[i], b[j], bn).t);
      accept(i, j, 1, closest(an, b[j], bn).t);
      accept(i, j, closest(b[j], a[i], an).t, 0);
      accept(i, j, closest(bn, a[i], an).t, 1);
      const x: AutoMovieVector3Tuple = sub(an, a[i]),
        y: AutoMovieVector3Tuple = sub(bn, b[j]),
        z: AutoMovieVector3Tuple = sub(b[j], a[i]);
      const xx: number = AutoMovieGeometrySolidVector.dot(x, x),
        yy: number = AutoMovieGeometrySolidVector.dot(y, y),
        xy: number = AutoMovieGeometrySolidVector.dot(x, y);
      const xz: number = AutoMovieGeometrySolidVector.dot(x, z),
        yz: number = AutoMovieGeometrySolidVector.dot(y, z),
        den: number = xx * yy - xy * xy;
      if (den > 0) {
        const u: number = (xz * yy - yz * xy) / den,
          v: number = (xz * xy - yz * xx) / den;
        if (u >= 0 && u <= 1 && v >= 0 && v <= 1) accept(i, j, u, v);
      }
    }
  function open(
    ring: AutoMovieVector3Tuple[],
    edge: number,
    t: number,
  ): AutoMovieVector3Tuple[] {
    const next: number = (edge + 1) % ring.length;
    if (t === 0 || t === 1) {
      const start: number = t === 0 ? edge : next;
      const walk: AutoMovieVector3Tuple[] = [
        ...ring.slice(start),
        ...ring.slice(0, start),
      ];
      return [...walk, walk[0]];
    }
    const p: AutoMovieVector3Tuple = add(
      ring[edge],
      scale(sub(ring[next], ring[edge]), t),
    );
    inserted(p, ring[edge], ring[next], t);
    return [p, ...ring.slice(edge + 1), ...ring.slice(0, edge + 1), p];
  }
  return [...open(a, ai, ta), ...open(b, bi, tb)];
}
