import type { AutoMovieGeometrySpatialSearchOperations } from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieMeshRayHit,
  IAutoMovieMeshRayQueryOptions,
} from "@automovie/interface";

import type { IPreparedBoxRay } from "./IPreparedBoxRay";
import { assertRayTrial } from "./assertRayTrial";
import { prepareBoxRay } from "./prepareBoxRay";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

/** Share leaf tests across visibility, nearest and exhaustive queries. */
export function castRayHierarchy(
  tree: IRayHierarchy,
): IAutoMovieDetailedMeshRayCaster {
  const count: number = tree.order.length;
  const { box, leftChild, rightChild, first, span, order, corner, indices } = tree;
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
    const ray: IPreparedBoxRay = prepareBoxRay(
      origin,
      direction,
      maximum,
      minimum,
    );
    const { dx, dy, dz, entry }: IPreparedBoxRay = ray;
    const excluded: ReadonlySet<number> | undefined =
      options?.excludedTriangles;
    if (excluded !== undefined)
      for (const triangle of excluded)
        if (
          !Number.isSafeInteger(triangle) ||
          triangle < 0 ||
          triangle >= count
        )
          throw new Error(
            "Ray exclusions must address original triangles of this mesh.",
          );
    if (count === 0) return null;
    const root: number | null = entry(box, box, 0, 3);
    if (root === null) return null;
    // Project along the strongest component. Scaling the direction by
    // one power of two keeps exact ratios between its components. Unlike
    // constructing edges from each triangle's own base, both neighbours
    // evaluate a common edge with the same products in opposite order.
    // https://github.com/mmp/pbrt-v3/blob/13d871faae88/src/shapes/triangle.cpp#L198-L250
    const z: number = Math.abs(dx) > Math.abs(dy)
      ? Math.abs(dx) > Math.abs(dz)
        ? 0
        : 2
      : Math.abs(dy) > Math.abs(dz)
        ? 1
        : 2;
    const x: number = (z + 1) % 3;
    const y: number = (z + 2) % 3;
    const ox: number = x === 0 ? ray.ox : x === 1 ? ray.oy : ray.oz;
    const oy: number = y === 0 ? ray.ox : y === 1 ? ray.oy : ray.oz;
    const oz: number = z === 0 ? ray.ox : z === 1 ? ray.oy : ray.oz;
    const dominant: number = z === 0 ? ray.vx : z === 1 ? ray.vy : ray.vz;
    const magnitude: number = Math.abs(dominant);
    // Unit camera rays already have a dominant component in [1/sqrt(3), 1].
    const scale: number = magnitude >= 0.5 && magnitude <= 1
      ? 1
      : powBinary64(2, Math.min(1023, -Math.floor(Math.log2(magnitude))));
    const sx: number = (x === 0 ? ray.vx : x === 1 ? ray.vy : ray.vz) * scale;
    const sy: number = (y === 0 ? ray.vx : y === 1 ? ray.vy : ray.vz) * scale;
    const sz: number = dominant * scale;
    const normalZ: number = z === 0 ? dx : z === 1 ? dy : dz;
    const scaledLength: number = ray.length === null
      ? Math.hypot(sx, sy, sz)
      : ray.length * scale;
    const determinantFloor: number = 1e-18 * Math.abs(sz) * scaledLength;
    let best: number = maximum;
    let bestTriangle: number = Infinity;
    let bestA: number = 0;
    let bestU: number = 0;
    let bestV: number = 0;
    let frontFacing: boolean = false;
    let found: boolean = false;
    // Store the near bound with each pending node. A closer leaf can
    // discard it without a second slab test, including after a refit.
    const stack: number[] = new Array<number>(2 * stackCapacity);
    let top: number = 0;
    stack[top++] = 0;
    stack[top++] = root;
    while (top > 0) {
      const start: number = stack[--top]!;
      const node: number = stack[--top]!;
      if (start > best) continue;
      const left: number = leftChild[node]!;
      if (left >= 0) {
        const right: number = rightChild[node]!;
        const a: number | null = entry(box, box, 6 * left, 6 * left + 3);
        const b: number | null = entry(box, box, 6 * right, 6 * right + 3);
        // Ties retain the original right-first traversal and zero signs.
        if (a !== null && b !== null && a < b && b <= best) {
          stack[top++] = right;
          stack[top++] = b;
          stack[top++] = left;
          stack[top++] = a;
        } else {
          if (a !== null && a <= best) {
            stack[top++] = left;
            stack[top++] = a;
          }
          if (b !== null && b <= best) {
            stack[top++] = right;
            stack[top++] = b;
          }
        }
        continue;
      }
      const end: number = first[node]! + span[node]!;
      for (let i: number = first[node]!; i < end; ++i) {
        const ordinal: number = order[i]!;
        if (excluded?.has(ordinal)) continue;
        // Refits share vertices as in PBRT's Triangle::Intersect.
        // https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/shapes/triangle.cpp#L174-L177
        const p: number = indices ? 3 * indices[3 * ordinal]! : 9 * i;
        const q: number = indices ? 3 * indices[3 * ordinal + 1]! : p + 3;
        const r: number = indices ? 3 * indices[3 * ordinal + 2]! : p + 6;
        const az: number = corner[p + z]! - oz;
        const bz: number = corner[q + z]! - oz;
        const cz: number = corner[r + z]! - oz;
        assertRayTrial(az, bz, cz, ordinal);
        const ax: number = (corner[p + x]! - ox) * sz - az * sx;
        const ay: number = (corner[p + y]! - oy) * sz - az * sy;
        const bx: number = (corner[q + x]! - ox) * sz - bz * sx;
        const by: number = (corner[q + y]! - oy) * sz - bz * sy;
        const cx: number = (corner[r + x]! - ox) * sz - cz * sx;
        const cy: number = (corner[r + y]! - oy) * sz - cz * sy;
        assertRayTrial(ax, bx, cx, ordinal);
        assertRayTrial(ay, by, cy, ordinal);
        const bc: number = bx * cy;
        const cb: number = by * cx;
        const ca: number = cx * ay;
        const ac: number = cy * ax;
        const ab: number = ax * by;
        const ba: number = ay * bx;
        assertRayTrial(bc, ca, ab, ordinal);
        assertRayTrial(cb, ac, ba, ordinal);
        const a: number = bc - cb;
        const b: number = ca - ac;
        const d: number = ab - ba;
        assertRayTrial(a, b, d, ordinal);
        if ((a < 0 || b < 0 || d < 0) && (a > 0 || b > 0 || d > 0)) continue;
        const det: number = a + b + d;
        assertRayTrial(det, 0, 0, ordinal);
        if (Math.abs(det) < determinantFloor || det === 0) continue;
        const u: number = b / det;
        const v: number = d / det;
        const front: boolean = (det > 0) !== (sz > 0);
        // Interpolate against the dominant coordinate, retaining exact
        // common-depth endpoints and the winding sign on zero travel.
        const depth: number = az === bz && az === cz
          ? az
          : (a / det) * az + u * bz + v * cz;
        const hit: number = depth === 0 ? (front ? 0 : -0) : depth / normalZ;
        assertRayTrial(hit, 0, 0, ordinal);
        if (hit < minimumTravel || hit > best) continue;
        if (options?.acceptTriangle?.(ordinal, front) === false) continue;
        if (hits !== undefined) {
          hits.push({
            distance: hit,
            triangle: ordinal,
            barycentric: [a / det, u, v],
            frontFacing: front,
          });
          continue;
        }
        // Opposite windings can produce opposite signs of zero. Detailed
        // hits keep the winning face's sign. nearest and nearestHit keep
        // the last admitted travel in traversal order.
        if (hit < best || ordinal < bestTriangle) {
          bestTriangle = ordinal;
          bestA = a / det;
          bestU = u;
          bestV = v;
          frontFacing = front;
        } else if (mode === "detailed") continue;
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
        barycentric: [bestA, bestU, bestV],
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
        (
          a: IAutoMovieDetailedMeshRayHit,
          b: IAutoMovieDetailedMeshRayHit,
        ): number =>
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
