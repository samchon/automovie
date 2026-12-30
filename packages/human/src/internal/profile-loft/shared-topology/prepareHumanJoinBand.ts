import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { boundHumanPatchDeviation } from "./boundHumanPatch";

type Point = AutoMovieVector3Tuple;
type Ends = readonly [Point | undefined, Point | undefined];

/**
 * Build one periodic cubic lattice, in mm, shared by production and
 * the independent atlas realizer. Differencing the entire control lines
 * carries both terms of the derivative of each physical handle L D.
 */
export function prepareHumanJoinBand(
  lines: readonly (readonly Point[])[],
  normals?: readonly Ends[],
) {
  const n = lines.length;
  const controls: Point[] = [];
  // One physical transverse coordinate for all four control curves. Its
  // step is the mean length of the two exposed borders between meridians.
  const steps: number[] = lines.map((line, i) => {
    const next = lines[(i + 1) % n]!;
    return (V.distance(line[0]!, next[0]!) + V.distance(line[3]!, next[3]!)) / 2;
  });
  // The derivative of the boundary curve lies in its common tangent
  // plane. Apply the same correction to its handle, preserving the full
  // derivative of the handle vector, including the change of its length.
  const corrections: [Point[], Point[]] = [[], []];
  for (const j of [0, 3, 1, 2]) {
    const derivative: Point[] = lines.map((line, i) => {
      const previous: number = (i + n - 1) % n;
      const h: number = steps[previous]!;
      const k: number = steps[i]!;
      if (h === 0 || k === 0) return [0, 0, 0];
      const slope: Point = V.combine([
        [k / (h * (h + k)), V.sub(line[j]!, lines[previous]![j]!)],
        [h / (k * (h + k)), V.sub(lines[(i + 1) % n]![j]!, line[j]!)],
      ]);
      const end: 0 | 1 = j <= 1 ? 0 : 1;
      const normal: Point | undefined = normals?.[i]?.[end];
      if (!normal) return slope;
      const adjustment: Point = corrections[end][i] ??= V.scale(normal, V.dot(slope, normal));
      return V.sub(slope, adjustment);
    });
    for (let i = 0; i < n; ++i) {
      const a = lines[i]![j]!;
      const b = lines[(i + 1) % n]![j]!;
      const span: number = steps[i]! / 3;
      const slot: number = 3 * (j * n + i);
      controls[slot] = a;
      controls[slot + 1] = V.add(a, V.scale(derivative[i]!, span));
      controls[slot + 2] = V.sub(b, V.scale(derivative[(i + 1) % n]!, span));
    }
  }
  const ids = (i: number): number[] => Array.from({ length: 16 }, (_, k) =>
    Math.floor(k / 4) * 3 * n + ((3 * i + k % 4) % (3 * n)));
  const transverse = (i: number, t: number): Point => {
    const s = 1 - t;
    const weights = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    const out: Point = [0, 0, 0];
    for (let j = 0; j < 4; ++j) {
      const k = j * 3 * n + 3 * i;
      const a = controls[k]!;
      const b = controls[k + 1]!;
      const w = 3 * weights[j]!;
      out[0] += w * (b[0] - a[0]);
      out[1] += w * (b[1] - a[1]);
      out[2] += w * (b[2] - a[2]);
    }
    return out;
  };
  return { controls, ids, transverse, steps };
}

/**
 * Reconstruct the interpolatory strip on the extracted points. A rail
 * has one derivative, computed once for both longitudinal neighbours.
 * The circumferential derivative of those handles then gives the same
 * twist from all four patches meeting at a site.
 */
export function certifyProjectedJoin(
  rows: readonly (readonly Point[])[],
  toleranceMm: number = 1000 * HUMAN_SKIN_ACCURACY,
  meridians?: readonly (readonly Point[])[],
  normals?: readonly (readonly (Point | undefined)[])[],
):
  { count: number; row: number; column: number; bound: number } | undefined {
  const last = rows[0]!.length - 1;
  const handles = rows.map((line, k) => line.map((point, i): Point => {
    const controls = meridians?.[k];
    const normal: Point | undefined = normals?.[k]?.[i];
    const inPlane = (direction: Point): Point => normal
      ? V.unit(V.sub(direction, V.scale(normal, V.dot(normal, direction)))) ?? [0, 0, 0]
      : direction;
    if (controls && (i === 0 || i === last)) {
      const offset: number = i === 0 ? 0 : 2;
      const direction = V.unit(V.sub(controls[offset + 1]!, controls[offset]!));
      if (direction) return inPlane(direction);
    }
    const a = line[Math.max(0, i - 1)]!;
    const b = line[Math.min(last, i + 1)]!;
    const incoming = V.unit(V.sub(point, a));
    const outgoing = V.unit(V.sub(b, point));
    return inPlane(incoming && outgoing ? V.unit(V.add(incoming, outgoing)) ?? [0, 0, 0]
      : incoming ?? outgoing ?? [0, 0, 0]);
  }));
  let failure: { count: number; row: number; column: number; bound: number } | undefined;
  for (let j = 0; j < last; ++j) {
    const band = prepareHumanJoinBand(rows.map((line, i) => {
      const a = line[j]!, b = line[j + 1]!;
      const span: number = V.distance(a, b) / 3;
      return [a, V.add(a, V.scale(handles[i]![j]!, span)), V.sub(b, V.scale(handles[i]![j + 1]!, span)), b];
    }), normals?.map((line): Ends => [line[j], line[j + 1]]));
    for (let i = 0; i < rows.length; ++i) {
      const net = band.ids(i).map((id) => band.controls[id]!);
      // This cell is already at its emitted resolution. Subdivision
      // can prove its orientation, but cannot reduce its chord error.
      const bound: number = boundHumanPatchDeviation(net, 0);
      if (bound > toleranceMm || !certifyHumanJoinPatch(net, toleranceMm)) {
        failure ??= { count: 0, row: j, column: i, bound };
        ++failure.count;
      }
    }
  }
  return failure;
}

function split(net: readonly Point[], stride: number): [Point[], Point[]] {
  const lo: Point[] = [];
  const hi: Point[] = [];
  const half = (a: Point, b: Point): Point => V.scale(V.add(a, b), 0.5);
  for (let j = 0; j < 4; ++j) {
    const a = j * (stride === 1 ? 4 : 1);
    const b = a + stride, c = b + stride, d = c + stride;
    const mid = half(net[b]!, net[c]!);
    lo[a] = net[a]!;
    lo[b] = half(net[a]!, net[b]!);
    lo[c] = half(lo[b]!, mid);
    hi[d] = net[d]!;
    hi[c] = half(net[c]!, net[d]!);
    hi[b] = half(mid, hi[c]!);
    hi[a] = lo[d] = half(lo[c]!, hi[b]!);
  }
  return [lo, hi];
}

/**
 * A bicubic derivative is a convex combination of its twelve forward
 * differences. If every pair has positive projected cross product, so
 * does the entire Jacobian. Bisect inconclusive hulls, keeping the same
 * orientation through the children. Never accept an unresolved leaf.
 */
export function certifyHumanJoinPatch(net: readonly Point[], toleranceMm: number = 1000 * HUMAN_SKIN_ACCURACY): boolean {
  // The same six levels as the independent atlas construction. Test
  // both requirements. Flatness alone cannot certify a folded cell.
  if (!(boundHumanPatchDeviation(net, 6) <= toleranceMm)) return false;
  const axis = V.cross(V.sub(net[3]!, net[0]!), V.sub(net[12]!, net[0]!));
  if (!(V.dot(axis, axis) > 0)) return false;
  return oriented(net, 6, axis);
}

function oriented(net: readonly Point[], depth: number, axis: Point): boolean {
  for (let i = 0; i < 16; ++i) {
    if (i % 4 === 3) continue;
    const cross = V.cross(axis, V.sub(net[i + 1]!, net[i]!));
    for (let j = 0; j < 12; ++j) {
      const a = net[j]!, b = net[j + 4]!;
      if (cross[0] * (b[0] - a[0]) + cross[1] * (b[1] - a[1]) + cross[2] * (b[2] - a[2]) > 0) continue;
      if (depth === 0) return false;
      for (const child of split(net, depth % 2 ? 4 : 1))
        if (!oriented(child, depth - 1, axis)) return false;
      return true;
    }
  }
  return true;
}
