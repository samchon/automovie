import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinContour } from "./IHumanSkinContour";
import { garmentWearerRows } from "./garmentWearerRows";

/**
 * Cut the whole skin with planes and separate the connected contours.
 *
 * As clad-body slices a mesh: the triangles that straddle the plane, one point per crossed
 * edge, and a union-find over the triangles that share them. The plane here has any normal,
 * as where it cuts a limb, and the copies of a physical seam point count as one.
 *
 * @returns Contours of at least three points through a point and across a
 *   normal, in the order of the skin's triangles.
 */
export function prepareHumanSkinContours(
  wearer: Pick<IAutoMovieGarmentWearer, "positions" | "indices" | "physicalVertices">,
): (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[] {
  const { positions, indices } = wearer;
  const count: number = positions.length / 3;
  const rows: Uint32Array | undefined = garmentWearerRows(wearer);
  const corners: Uint32Array = Uint32Array.from(indices, (i) => rows?.[i] ?? i);
  const faceCount: number = corners.length / 3;
  // Instance-scoped projection cache (at most 3 normals) and plane-cut cache (at most 64 cuts)
  // so repeated equal-normal / identical-plane queries inside one measurement pass never rescan.
  interface IProjection {
    readonly key: string;
    readonly heights: Float64Array;
    readonly lows: Float64Array;
    readonly highs: Float64Array;
  }
  const projections: Map<string, IProjection> = new Map();
  const cutCache: Map<string, IHumanSkinContour[]> = new Map();

  // Its `_edge_z`, `_face_min_z` and `_face_max_z`, kept per normal within this cutter instance.
  function project(normal: IAutoMovieVector3): IProjection {
    const key: string = `${normal.x},${normal.y},${normal.z}`;
    const existing: IProjection | undefined = projections.get(key);
    if (existing !== undefined) {
      projections.delete(key);
      projections.set(key, existing);
      return existing;
    }
    if (projections.size >= 3) {
      const oldest: string | undefined = projections.keys().next().value;
      if (oldest !== undefined) projections.delete(oldest);
    }
    const heights: Float64Array = new Float64Array(count);
    const lows: Float64Array = new Float64Array(faceCount);
    const highs: Float64Array = new Float64Array(faceCount);
    for (let i: number = 0; i < count; ++i)
      heights[i] = positions[3 *
        i]! * normal.x + positions[3 * i +
        1]! * normal.y +
        positions[3 * i + 2]! * normal.z;
    for (let face: number = 0; face < faceCount; ++face) {
      const a: number = heights[corners[3 * face]!]!;
      const b: number = heights[corners[3 * face + 1]!]!;
      const c: number = heights[corners[3 * face + 2]!]!;
      lows[face] = Math.min(a, b, c);
      highs[face] = Math.max(a, b, c);
    }
    const created: IProjection = { key, heights, lows, highs };
    projections.set(key, created);
    return created;
  }
  return (point, normal) => {
    const base: number = point.x * normal.x +
      point.y * normal.y +
      point.z * normal.z;
    const cutKey: string = `${normal.x},${normal.y},${normal.z}:${base}`;
    const cached: IHumanSkinContour[] | undefined = cutCache.get(cutKey);
    if (cached !== undefined) return cached;
    const { heights, lows, highs } = project(normal);
    const points: IAutoMovieVector3[] = [];
    const parents: number[] = [];
    const chords: [number, number, number][] = [];
    const lookup: Map<number, number> = new Map();
    const root = (i: number): number => {
      while (parents[i] !== i) i = parents[i]!;
      return i;
    };
    const cross = (a: number, b: number): number => {
      // A plane through a vertex has one source point across all incident
      // edges. Keep the half-open crossing convention along a coplanar edge.
      const vertex: number | undefined = heights[a] === base
        ? a
        : heights[b] === base
          ? b
          : undefined;
      const key: number = vertex === undefined
        ? Math.min(a, b) * count + Math.max(a, b)
        : -1 - vertex;
      const prior: number | undefined = lookup.get(key);
      if (prior !== undefined) return prior;
      const t: number = (heights[a]! - base) / (heights[a]! - heights[b]!);
      const at = (axis: number): number => vertex === undefined
        ? positions[3 * a + axis]! + t * (positions[3 * b + axis]! - positions[3 * a + axis]!)
        : positions[3 * vertex + axis]!;
      lookup.set(key, points.length);
      parents.push(points.length);
      return points.push({ x: at(0), y: at(1), z: at(2) }) - 1;
    };
    for (let face: number = 0; face < lows.length; ++face) {
      if (lows[face]! >= base || highs[face]! < base) continue;
      const ends: number[] = [];
      for (let j: number = 0; j < 3; ++j) {
        const a: number = corners[3 * face + j]!;
        const b: number = corners[3 * face + (j + 1) % 3]!;
        if (heights[a]! < base !== heights[b]! < base) ends.push(cross(a, b));
      }
      if (ends.length !== 2) continue;
      const a: number = ends[0]!;
      const b: number = ends[1]!;
      if (a === b) continue;
      chords.push([a, b, face]);
      parents[Math.max(root(a), root(b))] = Math.min(root(a), root(b));
    }
    const groups: Map<number, { points: IAutoMovieVector3[]; chords: [number, number][]; faces: number[] }> =
      new Map();
    const local: number[] = points.map((one, i) => {
      const id: number = root(i);
      const group = groups.get(id) ?? { points: [], chords: [], faces: [] };
      groups.set(id, group);
      return group.points.push(one) - 1;
    });
    for (const [a, b, face] of chords) {
      const group = groups.get(root(a))!;
      group.chords.push([local[a]!, local[b]!]);
      group.faces.push(face);
    }
    const result: IHumanSkinContour[] = [...groups.values()].filter((group) => group.points.length >= 3);
    if (cutCache.size >= 64) {
      const oldest: string | undefined = cutCache.keys().next().value;
      if (oldest !== undefined) cutCache.delete(oldest);
    }
    cutCache.set(cutKey, result);
    return result;
  };
}
