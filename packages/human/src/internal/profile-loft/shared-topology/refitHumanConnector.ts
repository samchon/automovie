import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { certifyHumanJoinPatch, prepareHumanJoinBand } from "./prepareHumanJoinBand";

/**
 * Continue the exposed meridians after both rims have landed. Project the
 * two physical derivatives onto their own tangent planes, then differentiate
 * the complete handles around the band. Keep a prescribed saddle or return
 * curve intact. Each candidate is committed with both neighbouring cells.
 */
export function refitHumanConnector(
  builder: HumanQuadManifoldBuilder,
  lines: AutoMovieVector3Tuple[][],
  sites: readonly (readonly number[])[],
  fitted: ReadonlySet<readonly number[]>,
  available: Uint8Array,
  nx: Float64Array,
  ny: Float64Array,
  nz: Float64Array,
  tolerance: number,
  neighbours?: ReadonlyMap<number, ReadonlySet<number>>,
  outside?: ReadonlyMap<number, number>,
  onRefusal?: (column: number) => void,
  shared?: ReadonlyMap<number, AutoMovieVector3Tuple>,
  fixed?: Uint8Array,
): number {
  type Point = AutoMovieVector3Tuple;
  const count: number = lines.length;
  type Ends = readonly [Point | undefined, Point | undefined];
  const candidates: Point[][] = lines.slice();
  const planes: Ends[] = [];
  const active: Set<number> = new Set();
  const refused: Set<number> = new Set();
  const normalAt = (v: number): Point => [nx[v]!, ny[v]!, nz[v]!];
  const tangent = (v: number, handle: Point): Point | null => {
    const normal: Point = normalAt(v);
    return V.unit(V.sub(handle, V.scale(normal, V.dot(handle, normal))));
  };
  // Follow the same physical generator into the parent. A corner of
  // a hole has two candidates and an explicit common diagonal. A
  // branch without a unique continuation keeps its authored derivative.
  const approach = (i: number, start: boolean, handle: Point): Point => {
    const ids = sites[i]!;
    const endpoint = (line: readonly number[]): number => line[start ? 0 : line.length - 1]!;
    const v: number = endpoint(ids);
    if (fixed?.[v]) return handle;
    const common = shared?.get(v);
    if (common) return common;
    const inner: number = ids[start ? 1 : ids.length - 2]!;
    const previous: number = endpoint(sites[(i + count - 1) % count]!);
    const next: number = endpoint(sites[(i + 1) % count]!);
    let parent: number | undefined = outside?.get(v);
    if (parent === undefined) {
      for (const u of neighbours?.get(v) ?? []) {
        if (u === inner || u === previous || u === next) continue;
        if (parent !== undefined) return handle;
        parent = u;
      }
    }
    if (parent === undefined || parent === inner || available[parent] !== 1) return handle;
    const p: Point = builder.getPosition(parent);
    const q: Point = builder.getPosition(v);
    const delta: Point = start ? V.sub(q, p) : V.sub(p, q);
    return V.dot(delta, handle) > 0 ? delta : handle;
  };
  for (let i: number = 0; i < count; ++i) {
    const ids = sites[i]!;
    const source = lines[i]!;
    const start: number = ids[0]!;
    const end: number = ids[ids.length - 1]!;
    planes.push([undefined, undefined]);
    if (!fitted.has(ids)) continue;
    // A shared rail, tape or prescribed saddle is a constraint. It must
    // never be overwritten by the other band using it as an interior row.
    if (available[start] !== 1 || available[end] !== 1) {
      refused.add(i);
      continue;
    }
    const a: Point = builder.getPosition(start);
    const b: Point = builder.getPosition(end);
    const first: Point | null = tangent(start, approach(i, true, V.sub(source[1]!, source[0]!)));
    const last: Point | null = tangent(end, approach(i, false, V.sub(source[3]!, source[2]!)));
    const scale: number = V.distance(a, b) / 3;
    if (!first || !last || scale === 0) {
      refused.add(i);
      continue;
    }
    candidates[i] = [a, V.add(a, V.scale(first, scale)), V.sub(b, V.scale(last, scale)), b];
    planes[i] = [normalAt(start), normalAt(end)];
    active.add(i);
  }

  // Each transverse patch uses the two bounding meridians and one
  // predecessor and successor to form its derivatives. Remove only the
  // support of a rejected patch, then form the affected derivatives
  // again. Every unsuccessful pass strictly decreases the active set.
  while (active.size) {
    const band = prepareHumanJoinBand(candidates, planes);
    const normals: Point[][] = [];
    const points: Point[][] = [];
    const reject: Set<number> = new Set();
    let orientation: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const ids = sites[i]!;
      const controls = candidates[i]!;
      normals.push([]);
      points.push([]);
      const support: number[] = [(i + count - 1) % count, i, (i + 1) % count, (i + 2) % count];
      if (support.some((k) => active.has(k)) &&
          !certifyHumanJoinPatch(band.ids(i).map((id) => band.controls[id]!), tolerance))
        for (const k of support) if (active.has(k)) reject.add(k);
      if (!active.has(i)) continue;
      const [a, b, c, d] = controls as [Point, Point, Point, Point];
      for (let j: number = 0; j < ids.length; ++j) {
        const v: number = ids[j]!;
        const t: number = j / (ids.length - 1);
        const s: number = 1 - t;
        const along: Point = V.combine([
          [s * s, V.sub(b, a)], [2 * s * t, V.sub(c, b)], [t * t, V.sub(d, c)],
        ]);
        const normal: Point | null = V.unit(V.cross(band.transverse(i, t), along));
        const dot: number = normal ? V.dot(normal, normalAt(v)) : 0;
        if (!orientation && !reject.has(i)) orientation = Math.sign(dot);
        if (!normal || dot * orientation <= 0) {
          reject.add(i);
          break;
        }
        if (j === 0 || j + 1 === ids.length) continue;
        const point: Point = V.combine([
          [s * s * s, a], [3 * t * s * s, b], [3 * t * t * s, c], [t * t * t, d],
        ]);
        if (available[v] && V.distance(point, builder.getPosition(v)) > tolerance) {
          reject.add(i);
          break;
        }
        normals[i]![j] = orientation > 0 ? normal : V.scale(normal, -1);
        points[i]![j] = point;
      }
    }
    if (reject.size) {
      for (const i of reject) {
        refused.add(i);
        active.delete(i);
        candidates[i] = lines[i]!;
        planes[i] = [undefined, undefined];
      }
      continue;
    }
    for (const i of active) {
      const ids = sites[i]!;
      lines[i] = candidates[i]!;
      for (let j: number = 1; j + 1 < ids.length; ++j) {
        const v: number = ids[j]!;
        if (available[v]) continue;
        builder.setPosition(v, points[i]![j]!);
        [nx[v], ny[v], nz[v]] = normals[i]![j]!;
      }
    }
    break;
  }
  if (onRefusal) for (const column of refused) onRefusal(column);
  return refused.size;
}
