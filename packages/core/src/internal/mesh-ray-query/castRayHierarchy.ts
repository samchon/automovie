import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieMeshRayHit,
  IAutoMovieMeshRayQueryOptions,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { assertRayTrial } from "./assertRayTrial";
import { slabTravel } from "./slabTravel";

/** Share leaf tests across visibility, nearest and exhaustive queries. */
export function castRayHierarchy(tree: IRayHierarchy): IAutoMovieDetailedMeshRayCaster {
  const count: number = tree.order.length;
  const { box, leftChild, rightChild, first, span, order, edge } = tree;
  // A median split halves the range rounded up. Depth-first traversal needs
  // room for the root and at most one pending sibling per descent.
  const stackCapacity: number = 1 + Math.ceil(Math.log2(Math.max(1, count)));
  function cast(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum: number | undefined,
    mode: "any" | "nearest" | "detailed" | "all",
    options?: IAutoMovieMeshRayQueryOptions,
    hits?: IAutoMovieDetailedMeshRayHit[],
  ): IAutoMovieMeshRayHit | IAutoMovieDetailedMeshRayHit | null {
    const minimumTravel: number = minimum === undefined ? 0 : minimum;
    if (
      origin.length !== 3 ||
      direction.length !== 3 ||
      !Number.isFinite(origin[0]) ||
      !Number.isFinite(origin[1]) ||
      !Number.isFinite(origin[2]) ||
      !Number.isFinite(direction[0]) ||
      !Number.isFinite(direction[1]) ||
      !Number.isFinite(direction[2]) ||
      (direction[0] === 0 && direction[1] === 0 && direction[2] === 0) ||
      !Number.isFinite(minimumTravel) ||
      minimumTravel < 0 ||
      !(maximum >= minimumTravel)
    )
      throw new Error(
        "A ray needs a three-coordinate origin, a nonzero direction and 0 <= minimum <= maximum.",
      );
    const length: number = Math.hypot(
      direction[0]!,
      direction[1]!,
      direction[2]!,
    );
    const excluded: ReadonlySet<number> | undefined =
      options?.excludedTriangles;
    if (excluded !== undefined)
      for (const triangle of excluded)
        if (!Number.isSafeInteger(triangle) || triangle < 0 || triangle >= count)
          throw new Error(
            "Ray exclusions must address original triangles of this mesh.",
          );
    if (count === 0) return null;
    const ox: number = origin[0]!;
    const oy: number = origin[1]!;
    const oz: number = origin[2]!;
    let dx: number = direction[0]! / length;
    let dy: number = direction[1]! / length;
    let dz: number = direction[2]! / length;
    if (
      overflowsBinary64(length) ||
      length < powBinary64(2, -1022)
    ) {
      // Binary64's smallest normal marks a representation regime, not an
      // admitted direction range: scale so one component has magnitude one.
      const scale: number = Math.max(
        Math.abs(direction[0]!),
        Math.abs(direction[1]!),
        Math.abs(direction[2]!),
      );
      const x: number = direction[0]! / scale;
      const y: number = direction[1]! / scale;
      const z: number = direction[2]! / scale;
      const scaledLength: number = Math.hypot(x, y, z);
      dx = x / scaledLength;
      dy = y / scaledLength;
      dz = z / scaledLength;
    }
    const ix: number = 1 / dx;
    const iy: number = 1 / dy;
    const iz: number = 1 / dz;
    let best: number = maximum;
    let bestTriangle: number = Infinity;
    let bestU: number = 0;
    let bestV: number = 0;
    let frontFacing: boolean = false;
    let found: boolean = false;
    const stack: number[] = new Array<number>(stackCapacity);
    let top: number = 0;
    stack[top++] = 0;
    while (top > 0) {
      const node: number = stack[--top]!;
      const b: number = 6 * node;
      // Slab test; a zero direction component leaves its slab unbounded
      // when the origin lies within it and empty otherwise.
      let t0: number = minimumTravel;
      let t1: number = best;
      if (dx === 0) {
        if (ox < box[b]! || ox > box[b + 3]!) continue;
      } else {
        let a: number = slabTravel(box[b]!, ox, ix, dx);
        let c: number = slabTravel(box[b + 3]!, ox, ix, dx);
        if (a > c) [a, c] = [c, a];
        if (a > t0) t0 = a;
        if (c < t1) t1 = c;
      }
      if (dy === 0) {
        if (oy < box[b + 1]! || oy > box[b + 4]!) continue;
      } else {
        let a: number = slabTravel(box[b + 1]!, oy, iy, dy);
        let c: number = slabTravel(box[b + 4]!, oy, iy, dy);
        if (a > c) [a, c] = [c, a];
        if (a > t0) t0 = a;
        if (c < t1) t1 = c;
      }
      if (dz === 0) {
        if (oz < box[b + 2]! || oz > box[b + 5]!) continue;
      } else {
        let a: number = slabTravel(box[b + 2]!, oz, iz, dz);
        let c: number = slabTravel(box[b + 5]!, oz, iz, dz);
        if (a > c) [a, c] = [c, a];
        if (a > t0) t0 = a;
        if (c < t1) t1 = c;
      }
      if (t0 > t1) continue;
      if (leftChild[node]! >= 0) {
        stack[top++] = leftChild[node]!;
        stack[top++] = rightChild[node]!;
        continue;
      }
      const end: number = first[node]! + span[node]!;
      for (let i: number = first[node]!; i < end; ++i) {
        const ordinal: number = order[i]!;
        if (excluded?.has(ordinal)) continue;
        const c: number = 9 * i;
        const e1x: number = edge[c + 3]!;
        const e1y: number = edge[c + 4]!;
        const e1z: number = edge[c + 5]!;
        const e2x: number = edge[c + 6]!;
        const e2y: number = edge[c + 7]!;
        const e2z: number = edge[c + 8]!;
        // A unit direction times a finite edge stays finite, so only these
        // differences can overflow. Every later product or difference is
        // tested before it can meet an opposite infinity.
        const px: number = dy * e2z - dz * e2y;
        const py: number = dz * e2x - dx * e2z;
        const pz: number = dx * e2y - dy * e2x;
        assertRayTrial(px, py, pz, ordinal);
        const ex: number = e1x * px;
        const ey: number = e1y * py;
        const ez: number = e1z * pz;
        assertRayTrial(ex, ey, ez, ordinal);
        const det: number = ex + ey + ez;
        assertRayTrial(det, 0, 0, ordinal);
        if (det > -1e-18 && det < 1e-18) continue;
        const inv: number = 1 / det;
        const sx: number = ox - edge[c]!;
        const sy: number = oy - edge[c + 1]!;
        const sz: number = oz - edge[c + 2]!;
        assertRayTrial(sx, sy, sz, ordinal);
        const ux: number = sx * px;
        const uy: number = sy * py;
        const uz: number = sz * pz;
        assertRayTrial(ux, uy, uz, ordinal);
        const u: number = (ux + uy + uz) * inv;
        assertRayTrial(u, 0, 0, ordinal);
        if (u < 0 || u > 1) continue;
        const syz: number = sy * e1z;
        const szy: number = sz * e1y;
        const szx: number = sz * e1x;
        assertRayTrial(syz, szy, szx, ordinal);
        const sxz: number = sx * e1z;
        const sxy: number = sx * e1y;
        const syx: number = sy * e1x;
        assertRayTrial(sxz, sxy, syx, ordinal);
        const qx: number = syz - szy;
        const qy: number = szx - sxz;
        const qz: number = sxy - syx;
        assertRayTrial(qx, qy, qz, ordinal);
        const v: number = (dx * qx + dy * qy + dz * qz) * inv;
        assertRayTrial(v, 0, 0, ordinal);
        if (v < 0 || u + v > 1) continue;
        const hx: number = e2x * qx;
        const hy: number = e2y * qy;
        const hz: number = e2z * qz;
        assertRayTrial(hx, hy, hz, ordinal);
        const hit: number = (hx + hy + hz) * inv;
        assertRayTrial(hit, 0, 0, ordinal);
        if (hit < minimumTravel || hit > best) continue;
        // Möller–Trumbore's determinant is -direction · (e1 × e2).
        // Admission must precede narrowing the travel interval.
        if (options?.acceptTriangle?.(ordinal, det > 0) === false) continue;
        if (hits !== undefined) {
          hits.push({
            distance: hit,
            triangle: ordinal,
            barycentric: [1 - (u + v), u, v],
            frontFacing: det > 0,
          });
          continue;
        }
        // Every admitted equal hit is visited, so the attributed triangle is
        // the lowest original ordinal and `best` keeps the raw computed zero.
        if (hit < best || ordinal < bestTriangle) {
          bestTriangle = ordinal;
          bestU = u;
          bestV = v;
          frontFacing = det > 0;
        }
        best = hit;
        found = true;
        if (mode === "any") return { distance: best, triangle: bestTriangle };
      }
    }
    if (!found) return null;
    if (mode === "detailed")
      return {
        distance: best,
        triangle: bestTriangle,
        barycentric: [1 - (bestU + bestV), bestU, bestV],
        frontFacing,
      };
    return { distance: best, triangle: bestTriangle };
  }
  return {
    nearest: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
      options?: IAutoMovieMeshRayQueryOptions,
    ): number | null =>
      cast(origin, direction, maximum, minimum, "nearest", options)?.distance ??
      null,
    nearestHit: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
      options?: IAutoMovieMeshRayQueryOptions,
    ): IAutoMovieMeshRayHit | null =>
      cast(origin, direction, maximum, minimum, "nearest", options),
    nearestDetailed: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
      options?: IAutoMovieMeshRayQueryOptions,
    ): IAutoMovieDetailedMeshRayHit | null => {
      const hit = cast(origin, direction, maximum, minimum, "detailed", options);
      return hit !== null && "barycentric" in hit ? hit : null;
    },
    allHits: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
      options?: IAutoMovieMeshRayQueryOptions,
    ): IAutoMovieDetailedMeshRayHit[] => {
      const hits: IAutoMovieDetailedMeshRayHit[] = [];
      cast(origin, direction, maximum, minimum, "all", options, hits);
      return hits.sort(
        (a: IAutoMovieDetailedMeshRayHit, b: IAutoMovieDetailedMeshRayHit): number =>
          a.distance - b.distance || a.triangle - b.triangle,
      );
    },
    blocked: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
      options?: IAutoMovieMeshRayQueryOptions,
    ): boolean =>
      cast(origin, direction, maximum, minimum, "any", options) !== null,
  };
}
