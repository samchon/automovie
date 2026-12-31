import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinContour } from "./IHumanSkinContour";

/**
 * Cut the whole skin with planes and separate the connected contours.
 *
 * As clad-body slices a mesh: the triangles that straddle the plane, one point per crossed
 * edge, and a union-find over the triangles that share them. The plane here has any normal,
 * as where it cuts a limb, and the copies of a physical seam point count as one.
 *
 * @param rows Admitted seam representatives, or null when every row is distinct.
 * @returns Contours of at least three points through a point and across a
 *   normal, in the order of the skin's triangles. Visit the indexed skin
 *   once per physical vertex for the shoulder landmarks.
 */
export function prepareHumanSkinContours(
  wearer: Pick<IAutoMovieGarmentWearer, "positions" | "indices" | "physicalVertices">,
  rows: Uint32Array | null = AutoMovieGeometryGarment.garmentWearerRows(wearer) ?? null,
): IContours {
  const { positions, indices } = wearer;
  const count: number = positions.length / 3;
  const corners: Uint32Array = Uint32Array.from(indices, (i) => rows?.[i] ?? i);
  const near: ReturnType<typeof AutoMovieGeometryGarment.prepareGarmentSectionRanges> = AutoMovieGeometryGarment.prepareGarmentSectionRanges(
    positions,
    corners,
  );
  function cut(point: IAutoMovieVector3, normal: IAutoMovieVector3): IHumanSkinContour[] {
    const height = (x: number, y: number, z: number): number => x * normal.x +
      y * normal.y +
      z * normal.z;
    const base: number = height(point.x, point.y, point.z);
    const heightOf = (i: number): number => height(
      positions[3 * i]!,
      positions[3 * i + 1]!,
      positions[3 * i + 2]!,
    );
    const points: IAutoMovieVector3[] = [];
    const parents: number[] = [];
    const chords: [number, number, number][] = [];
    const lookup: Map<number, number> = new Map();
    const root = (i: number): number => {
      // Halve the path without changing the first point of a component.
      while (parents[i] !== i) {
        parents[i] = parents[parents[i]!]!;
        i = parents[i]!;
      }
      return i;
    };
    const cross = (a: number, b: number): number => {
      // A plane through a vertex has one source point across all incident
      // edges. Keep the half-open crossing convention along a coplanar edge.
      const from: number = heightOf(a);
      const to: number = heightOf(b);
      const vertex: number | undefined = from === base
        ? a
        : to === base
          ? b
          : undefined;
      const key: number = vertex === undefined
        ? Math.min(a, b) * count + Math.max(a, b)
        : -1 - vertex;
      const prior: number | undefined = lookup.get(key);
      if (prior !== undefined) return prior;
      const t: number = (from - base) / (from - to);
      const at = (axis: number): number => vertex === undefined
        ? positions[3 * a + axis]! + t * (positions[3 * b + axis]! - positions[3 * a + axis]!)
        : positions[3 * vertex + axis]!;
      lookup.set(key, points.length);
      parents.push(points.length);
      return points.push({ x: at(0), y: at(1), z: at(2) }) - 1;
    };
    for (
      const [start, stop] of
      near(normal, height, (low, high) => low < base && high >= base)
    )
      for (let at: number = start; at < stop; at += 3) {
        const p: number = corners[at]!;
        const q: number = corners[at + 1]!;
        const r: number = corners[at + 2]!;
        const [first, second, third]: [boolean, boolean, boolean] =
          [heightOf(p) < base, heightOf(q) < base, heightOf(r) < base];
        if (first === second && second === third) continue;
        // One corner stands alone on its side, so two edges cross, in the order of the corners.
        const ends: number[] = [];
        if (first !== second) ends.push(cross(p, q));
        if (second !== third) ends.push(cross(q, r));
        if (third !== first) ends.push(cross(r, p));
        const [a, b] = ends as [number, number];
        if (a === b) continue;
        chords.push([a, b, at / 3]);
        const firstRoot: number = root(a);
        const secondRoot: number = root(b);
        if (firstRoot !== secondRoot)
          parents[Math.max(firstRoot, secondRoot)] =
            Math.min(firstRoot, secondRoot);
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
    return [...groups.values()].filter((group) => group.points.length >= 3);
  }

  // The same row as a cut would see, once even where seam copies meet.
  function visit(accept: (point: IAutoMovieVector3) => void): void {
    const seen = new Uint8Array(Math.ceil(count / 8));
    for (const row of corners) {
      const slot = row >>> 3;
      const bit = 1 << (row & 7);
      if (seen[slot]! & bit) continue;
      seen[slot]! |= bit;
      const i = 3 * row;
      accept({ x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! });
    }
  }
  return Object.assign(cut, { visit });
}

interface IContours {
  (point: IAutoMovieVector3, normal: IAutoMovieVector3): IHumanSkinContour[];
  visit(accept: (point: IAutoMovieVector3) => void): void;
}
