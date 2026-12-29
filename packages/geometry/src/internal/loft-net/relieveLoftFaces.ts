import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { cross } from "../vectors/tuple3/cross";
import { dot } from "../vectors/tuple3/dot";
import { sub } from "../vectors/tuple3/sub";
import type { openLoftFaces } from "./openLoftFaces";

type Vector = Readonly<AutoMovieVector3Tuple>;
type Landing = ReturnType<Parameters<typeof openLoftFaces>[0]["land"]>;

interface ICorner {
  readonly point: Vector;
  readonly normal: Vector;
  readonly shift: AutoMovieVector3Tuple;
}

interface IConstraint {
  readonly terms: readonly { readonly shift: AutoMovieVector3Tuple; readonly slope: Vector }[];
  readonly deficit: number;
  readonly squared: number;
}

/** ESTIMATES: the two ends of a narrow strip and the row on either side can make room over three rings. */
const RINGS: number = 3;
/** ESTIMATES: cross the patch repeatedly in each tangent solve. Leave room for curvature on landing. */
const SWEEPS: number = 36;
const MARGIN: number = 1.08;
const RELAXATION: number = 1.2;

/**
 * Open outward faces that are still too narrow after moving one corner at a time.
 *
 * Project the shifts together onto the tangent half-spaces of the mean ratio bounds.
 * For doubled area A and sum S of squared edges, the bound is A - q S / sqrt(12) >= 0.
 * A corner and its reflection share one shift. Add their derivatives before projecting,
 * including on triangles that straddle the reflection plane along an unmatched diagonal.
 *
 * @returns Whether the landed patch reduced the squared shortfall without turning any face.
 */
export function relieveLoftFaces({
  indices, count, total, faces, around, point, normal, formOf, minimum, land, put,
}: {
  readonly indices: Uint32Array;
  readonly count: number;
  readonly total: number;
  readonly faces: readonly number[];
  readonly around: (id: number) => Uint32Array;
  readonly point: (id: number) => Vector;
  readonly normal: (id: number) => Vector;
  readonly formOf: (face: number) => number;
  readonly minimum: (face: number) => number;
  readonly land: (id: number, from: Vector) => Landing;
  readonly put: (id: number, at: Vector, out: Vector) => void;
}): boolean {
  const patch = new Set(faces);
  const corners = new Map<number, ICorner>();
  // The last ring is held. Every face incident to a moving corner is in the patch.
  for (let ring = 0; ring < RINGS; ++ring)
    for (const face of [...patch])
      for (let i = face; i < face + 3; ++i) {
        const id: number = indices[i]! % count;
        if (corners.has(id)) continue;
        corners.set(id, { point: point(id), normal: normal(id), shift: [0, 0, 0] });
        for (let j = id; j < total; j += count) for (const other of around(j)) patch.add(other);
      }
  const cost = (): number => {
    let sum: number = 0;
    for (const face of patch) {
      const form: number = formOf(face);
      if (!(form > 0)) return Infinity;
      const short: number = minimum(face) - form;
      if (short > 0) sum += short * short;
    }
    return sum;
  };
  const before: number = cost();
  if (!Number.isFinite(before) || !before) return false;

  const rows: IConstraint[] = [];
  for (const face of patch) {
    const ids = [indices[face]!, indices[face + 1]!, indices[face + 2]!] as const;
    const points = [point(ids[0]), point(ids[1]), point(ids[2])] as const;
    const [a, b, c] = points;
    const u = sub(b, a), v = sub(c, a), w = sub(c, b);
    const out = cross(u, v);
    const area: number = Math.sqrt(dot(out, out));
    const goal: number = MARGIN * minimum(face) / Math.sqrt(12);
    const edges: number = dot(u, u) + dot(v, v) + dot(w, w);
    const slopes = new Map<ICorner, AutoMovieVector3Tuple>();
    for (let k = 0; k < 3; ++k) {
      const id: number = ids[k]!;
      const corner = corners.get(id % count);
      if (!corner) continue;
      const p = points[k]!, q = points[(k + 1) % 3]!, r = points[(k + 2) % 3]!;
      const slope = cross(sub(q, r), out);
      for (let j = 0; j < 3; ++j) slope[j] = slope[j]! / area - 2 * goal * (2 * p[j]! - q[j]! - r[j]!);
      if (id >= count) slope[0] = -slope[0];
      const previous = slopes.get(corner);
      if (previous) for (let j = 0; j < 3; ++j) slope[j]! += previous[j]!;
      slopes.set(corner, slope);
    }
    let squared: number = 0;
    const terms = Array.from(slopes, ([{ shift, normal: n }, slope]) => {
      const away: number = dot(n, slope);
      for (let j = 0; j < 3; ++j) slope[j]! -= away * n[j]!;
      squared += dot(slope, slope);
      return { shift, slope };
    });
    if (squared > 0) rows.push({ terms, squared, deficit: goal * edges - area });
  }
  for (let sweep = 0; sweep < SWEEPS; ++sweep) {
    let changed: boolean = false;
    for (const { terms, squared, deficit } of rows) {
      let left: number = deficit;
      for (const { shift, slope } of terms) left -= dot(shift, slope);
      if (left <= 0) continue;
      const along: number = RELAXATION * left / squared;
      for (const { shift, slope } of terms)
        for (let j = 0; j < 3; ++j) shift[j]! += along * slope[j]!;
      changed = true;
    }
    if (!changed) break;
  }

  const moving = [...corners].filter(([, { shift }]) => dot(shift, shift) > 0);
  for (let share = 1; share >= 1 / 16; share /= 2) {
    const trial: Landing[] = [];
    for (const [id, { point: p, shift: d }] of moving) {
      const at = land(id, [p[0] + share * d[0], p[1] + share * d[1], p[2] + share * d[2]]);
      if (!at.landed) continue;
      put(id, at.point, at.normal);
      trial.push(at);
    }
    if (cost() < before) {
      for (const at of trial) at.accept?.();
      return true;
    }
    for (const [id, original] of moving) put(id, original.point, original.normal);
  }
  return false;
}
