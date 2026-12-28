import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieMeshRayHit,
  IAutoMovieMeshRayQueryOptions,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type * as AutoMovieGeometrySpatialSearchOperations from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { assertRayTrial } from "./assertRayTrial";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

// PBRT expands far by 2 gamma(3) for subtraction, reciprocal and
// multiplication; round outwards on both sides for closed endpoints.
const SLAB_GUARD: number = 4 * Number.EPSILON;
const SLAB_NEAR_SCALE: number = 1 - SLAB_GUARD;
const SLAB_FAR_SCALE: number = 1 + SLAB_GUARD;

/**
 * Share leaf tests across visibility, nearest and exhaustive queries.
 *
 * @reference [pbrt-v3](https://github.com/mmp/pbrt-v3): the watertight edge functions
 * of a triangle
 */
export function castRayHierarchy(
  tree: IRayHierarchy,
): IAutoMovieDetailedMeshRayCaster {
  const count: number = tree.order.length;
  const { box, leftChild, rightChild, first, span, order, corner } = tree;
  let treeDepth: number = 0;
  for (
    let remaining: number = Math.max(1, count) - 1;
    remaining > 0;
    remaining = Math.floor(remaining / 2)
  )
    ++treeDepth;
  const initialCapacity: number = Math.max(64, 1 + treeDepth);
  // Instance-owned traversal stacks reused across sequential ray casts on this
  // caster; re-entrant calls (from options.acceptTriangle) fall back to local
  // buffers. Zero module-level mutable state.
  let sharedNodes: Int32Array = new Int32Array(initialCapacity);
  let sharedNears: Float64Array = new Float64Array(initialCapacity);
  let activeCast: boolean = false;
  const f64View: Float64Array = new Float64Array(1);
  const u32View: Uint32Array = new Uint32Array(f64View.buffer);

  function powerScaleForDominant(magnitude: number): number {
    f64View[0] = magnitude;
    const hi: number = u32View[1]!;
    const expBits: number = (hi >>> 20) & 0x7ff;
    let floorLog2: number;
    if (expBits > 0) {
      floorLog2 = expBits - 1023;
    } else {
      const hi20: number = hi & 0xfffff;
      floorLog2 =
        hi20 !== 0
          ? -1011 - Math.clz32(hi20)
          : -1043 - Math.clz32(u32View[0]!);
    }
    const shift: number = Math.min(1023, -floorLog2);
    return shift < -1022 ? powerOfTwo(-1022) * 0.5 : powerOfTwo(shift);
  }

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
    const vx: number = direction[0]!;
    const vy: number = direction[1]!;
    const vz: number = direction[2]!;
    if (
      origin.length !== 3 ||
      direction.length !== 3 ||
      (vx === 0 && vy === 0 && vz === 0) ||
      minimumTravel < 0 ||
      minimumTravel > maximum
    )
      throw new Error(
        "A ray needs a three-coordinate origin, a nonzero direction and 0 <= minimum <= maximum.",
      );
    const ox0: number = origin[0]!;
    const oy0: number = origin[1]!;
    const oz0: number = origin[2]!;
    const rawLength: number = hypotBinary64(vx, vy, vz);
    let dx: number = vx / rawLength;
    let dy: number = vy / rawLength;
    let dz: number = vz / rawLength;
    const exceptional: boolean =
      overflowsBinary64(rawLength) || rawLength < MINIMUM_NORMAL_BINARY64;
    if (exceptional) {
      // Binary64's smallest normal marks a representation regime, not an
      // admitted direction range: scale so one component has magnitude one.
      const maxComp: number = Math.max(
        Math.abs(vx),
        Math.abs(vy),
        Math.abs(vz),
      );
      const nx: number = vx / maxComp;
      const ny: number = vy / maxComp;
      const nz: number = vz / maxComp;
      const nLen: number = hypotBinary64(nx, ny, nz);
      dx = nx / nLen;
      dy = ny / nLen;
      dz = nz / nLen;
    }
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
    const ix: number = 1 / dx;
    const iy: number = 1 / dy;
    const iz: number = 1 / dz;
    const ixInf: boolean = ix === Infinity || ix === -Infinity;
    const iyInf: boolean = iy === Infinity || iy === -Infinity;
    const izInf: boolean = iz === Infinity || iz === -Infinity;
    const fastSlab: boolean =
      !ixInf && !iyInf && !izInf && dx !== 0 && dy !== 0 && dz !== 0;
    const xNear: number = ix > 0 ? 0 : 3;
    const xFar: number = ix > 0 ? 3 : 0;
    const yNear: number = iy > 0 ? 1 : 4;
    const yFar: number = iy > 0 ? 4 : 1;
    const zNear: number = iz > 0 ? 2 : 5;
    const zFar: number = iz > 0 ? 5 : 2;
    const root: number = fastSlab
      ? slabBoxEntryFast(
          box,
          0,
          ox0,
          oy0,
          oz0,
          ix,
          iy,
          iz,
          xNear,
          xFar,
          yNear,
          yFar,
          zNear,
          zFar,
          minimumTravel,
          maximum,
        )
      : slabBoxEntry(
          box,
          0,
          ox0,
          oy0,
          oz0,
          dx,
          dy,
          dz,
          ix,
          iy,
          iz,
          ixInf,
          iyInf,
          izInf,
          minimumTravel,
          maximum,
        );
    if (root < 0) return null;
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
    const ox: number = x === 0 ? ox0 : x === 1 ? oy0 : oz0;
    const oy: number = y === 0 ? ox0 : y === 1 ? oy0 : oz0;
    const oz: number = z === 0 ? ox0 : z === 1 ? oy0 : oz0;
    const dominant: number = z === 0 ? vx : z === 1 ? vy : vz;
    const magnitude: number = Math.abs(dominant);
    // Unit camera rays already have a dominant component in [1/sqrt(3), 1].
    const scale: number = magnitude >= 0.5 && magnitude <= 1
      ? 1
      : powerScaleForDominant(magnitude);
    const sx: number = (x === 0 ? vx : x === 1 ? vy : vz) * scale;
    const sy: number = (y === 0 ? vx : y === 1 ? vy : vz) * scale;
    const sz: number = dominant * scale;
    const normalZ: number = z === 0 ? dx : z === 1 ? dy : dz;
    const accept: IAutoMovieMeshRayQueryOptions["acceptTriangle"] =
      options?.acceptTriangle;
    let best: number = maximum;
    let bestTriangle: number = Infinity;
    let bestA: number = 0;
    let bestU: number = 0;
    let bestV: number = 0;
    let frontFacing: boolean = false;
    let found: boolean = false;
    const ownsStack: boolean = !activeCast;
    if (ownsStack) activeCast = true;
    let nodeStack: Int32Array = ownsStack
      ? sharedNodes
      : new Int32Array(initialCapacity);
    let nearStack: Float64Array = ownsStack
      ? sharedNears
      : new Float64Array(initialCapacity);
    try {
      if (mode === "any") {
        if (root > maximum) return null;
        let top: number = 0;
        nodeStack[top++] = 0;
        while (top > 0) {
          const node: number = nodeStack[--top]!;
          const left: number = leftChild[node]!;
          if (left >= 0) {
            const right: number = rightChild[node]!;
            const a: number = fastSlab
              ? slabBoxEntryFast(
                  box,
                  6 * left,
                  ox0,
                  oy0,
                  oz0,
                  ix,
                  iy,
                  iz,
                  xNear,
                  xFar,
                  yNear,
                  yFar,
                  zNear,
                  zFar,
                  minimumTravel,
                  maximum,
                )
              : slabBoxEntry(
                  box,
                  6 * left,
                  ox0,
                  oy0,
                  oz0,
                  dx,
                  dy,
                  dz,
                  ix,
                  iy,
                  iz,
                  ixInf,
                  iyInf,
                  izInf,
                  minimumTravel,
                  maximum,
                );
            const b: number = fastSlab
              ? slabBoxEntryFast(
                  box,
                  6 * right,
                  ox0,
                  oy0,
                  oz0,
                  ix,
                  iy,
                  iz,
                  xNear,
                  xFar,
                  yNear,
                  yFar,
                  zNear,
                  zFar,
                  minimumTravel,
                  maximum,
                )
              : slabBoxEntry(
                  box,
                  6 * right,
                  ox0,
                  oy0,
                  oz0,
                  dx,
                  dy,
                  dz,
                  ix,
                  iy,
                  iz,
                  ixInf,
                  iyInf,
                  izInf,
                  minimumTravel,
                  maximum,
                );
            if (top + 2 > nodeStack.length) {
              const grownN: Int32Array = new Int32Array(nodeStack.length * 2);
              const grownT: Float64Array = new Float64Array(
                nearStack.length * 2,
              );
              grownN.set(nodeStack);
              grownT.set(nearStack);
              nodeStack = grownN;
              nearStack = grownT;
              if (ownsStack) {
                sharedNodes = grownN;
                sharedNears = grownT;
              }
            }
            if (a >= 0 && b >= 0 && a < b && b <= maximum) {
              nodeStack[top++] = right;
              nodeStack[top++] = left;
            } else {
              if (a >= 0 && a <= maximum) nodeStack[top++] = left;
              if (b >= 0 && b <= maximum) nodeStack[top++] = right;
            }
            continue;
          }
          const end: number = first[node]! + span[node]!;
          for (let i: number = first[node]!; i < end; ++i) {
            const ordinal: number = order[i]!;
            if (excluded !== undefined && excluded.has(ordinal)) continue;
            const p: number = 9 * i;
            const q: number = p + 3;
            const r: number = p + 6;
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
            if ((a < 0 ||
              b < 0 ||
              d < 0) && (a > 0 ||
              b > 0 ||
              d > 0))
              continue;
            const det: number = a + b + d;
            assertRayTrial(det, 0, 0, ordinal);
            if (det === 0) continue;
            const u: number = b / det;
            const v: number = d / det;
            const front: boolean = (det > 0) !== (sz > 0);
            const depth: number = az === bz && az === cz
              ? az
              : (a / det) * az + u * bz + v * cz;
            const hit: number = depth === 0
              ? front
                ? 0
                : -0
              : depth / normalZ;
            assertRayTrial(hit, 0, 0, ordinal);
            if (hit < minimumTravel || hit > maximum) continue;
            if (accept !== undefined && accept(ordinal, front) === false)
              continue;
            return { distance: hit, triangle: ordinal };
          }
        }
        return null;
      }

      // Store the near bound with each pending node. A closer leaf can
      // discard it without a second slab test, including after a refit.
      let top: number = 0;
      nodeStack[top] = 0;
      nearStack[top] = root;
      ++top;
      while (top > 0) {
        --top;
        const start: number = nearStack[top]!;
        const node: number = nodeStack[top]!;
        if (start > best) continue;
        const left: number = leftChild[node]!;
        if (left >= 0) {
          const right: number = rightChild[node]!;
          const a: number = fastSlab
            ? slabBoxEntryFast(
                box,
                6 * left,
                ox0,
                oy0,
                oz0,
                ix,
                iy,
                iz,
                xNear,
                xFar,
                yNear,
                yFar,
                zNear,
                zFar,
                minimumTravel,
                best,
              )
            : slabBoxEntry(
                box,
                6 * left,
                ox0,
                oy0,
                oz0,
                dx,
                dy,
                dz,
                ix,
                iy,
                iz,
                ixInf,
                iyInf,
                izInf,
                minimumTravel,
                best,
              );
          const b: number = fastSlab
            ? slabBoxEntryFast(
                box,
                6 * right,
                ox0,
                oy0,
                oz0,
                ix,
                iy,
                iz,
                xNear,
                xFar,
                yNear,
                yFar,
                zNear,
                zFar,
                minimumTravel,
                best,
              )
            : slabBoxEntry(
                box,
                6 * right,
                ox0,
                oy0,
                oz0,
                dx,
                dy,
                dz,
                ix,
                iy,
                iz,
                ixInf,
                iyInf,
                izInf,
                minimumTravel,
                best,
              );
          if (top + 2 > nodeStack.length) {
            const grownN: Int32Array = new Int32Array(nodeStack.length * 2);
            const grownT: Float64Array = new Float64Array(nearStack.length * 2);
            grownN.set(nodeStack);
            grownT.set(nearStack);
            nodeStack = grownN;
            nearStack = grownT;
            if (ownsStack) {
              sharedNodes = grownN;
              sharedNears = grownT;
            }
          }
          // Ties retain the original right-first traversal and zero signs.
          if (a >= 0 && b >= 0 && a < b && b <= best) {
            nodeStack[top] = right;
            nearStack[top] = b;
            ++top;
            nodeStack[top] = left;
            nearStack[top] = a;
            ++top;
          } else {
            if (a >= 0 && a <= best) {
              nodeStack[top] = left;
              nearStack[top] = a;
              ++top;
            }
            if (b >= 0 && b <= best) {
              nodeStack[top] = right;
              nearStack[top] = b;
              ++top;
            }
          }
          continue;
        }
        const end: number = first[node]! + span[node]!;
        for (let i: number = first[node]!; i < end; ++i) {
          const ordinal: number = order[i]!;
          if (excluded !== undefined && excluded.has(ordinal)) continue;
          const p: number = 9 * i;
          const q: number = p + 3;
          const r: number = p + 6;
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
          // The three weights have one sign, so the hit lies within the triangle however small this is.
          if (det === 0) continue;
          const w0: number = a / det;
          const u: number = b / det;
          const v: number = d / det;
          const front: boolean = (det > 0) !== (sz > 0);
          // Interpolate against the dominant coordinate, retaining exact
          // common-depth endpoints and the winding sign on zero travel.
          const depth: number = az === bz && az === cz
            ? az
            : w0 * az + u * bz + v * cz;
          const hit: number = depth === 0 ? (front ? 0 : -0) : depth / normalZ;
          assertRayTrial(hit, 0, 0, ordinal);
          if (hit < minimumTravel || hit > best) continue;
          if (accept !== undefined && accept(ordinal, front) === false)
            continue;
          if (hits !== undefined) {
            hits.push({
              distance: hit,
              triangle: ordinal,
              barycentric: [w0, u, v],
              frontFacing: front,
            });
            continue;
          }
          // Opposite windings can produce opposite signs of zero. Detailed
          // hits keep the winning face's sign. nearest and nearestHit keep
          // the last admitted travel in traversal order.
          if (hit < best || ordinal < bestTriangle) {
            bestTriangle = ordinal;
            bestA = w0;
            bestU = u;
            bestV = v;
            frontFacing = front;
          } else if (mode === "detailed") continue;
          best = hit;
          found = true;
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
    } finally {
      if (ownsStack) activeCast = false;
    }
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

function slabBoxEntryFast(
  box: Float64Array,
  base: number,
  ox: number,
  oy: number,
  oz: number,
  ix: number,
  iy: number,
  iz: number,
  xNear: number,
  xFar: number,
  yNear: number,
  yFar: number,
  zNear: number,
  zFar: number,
  minimumTravel: number,
  maximum: number,
): number {
  let near: number = minimumTravel;
  let far: number = maximum;
  const tx0: number = (box[base + xNear]! - ox) * ix;
  const tx1: number = (box[base + xFar]! - ox) * ix;
  if (tx0 > near) near = tx0;
  if (tx1 < far) far = tx1;
  const ty0: number = (box[base + yNear]! - oy) * iy;
  const ty1: number = (box[base + yFar]! - oy) * iy;
  if (ty0 > near) near = ty0;
  if (ty1 < far) far = ty1;
  const tz0: number = (box[base + zNear]! - oz) * iz;
  const tz1: number = (box[base + zFar]! - oz) * iz;
  if (tz0 > near) near = tz0;
  if (tz1 < far) far = tz1;
  const scaledNear: number = near * SLAB_NEAR_SCALE;
  const start: number = scaledNear > minimumTravel ? scaledNear : minimumTravel;
  return start <= far * SLAB_FAR_SCALE ? start : -1;
}

function slabBoxEntry(
  box: Float64Array,
  base: number,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  ix: number,
  iy: number,
  iz: number,
  ixInf: boolean,
  iyInf: boolean,
  izInf: boolean,
  minimumTravel: number,
  maximum: number,
): number {
  let near: number = minimumTravel;
  let far: number = maximum;
  if (dx === 0) {
    if (ox < box[base]! || ox > box[base + 3]!) return -1;
  } else {
    const da: number = box[base]! - ox;
    const db: number = box[base + 3]! - ox;
    const a: number = ixInf ? da / dx : da * ix;
    const b: number = ixInf ? db / dx : db * ix;
    if (a < b) {
      if (a > near) near = a;
      if (b < far) far = b;
    } else {
      if (b > near) near = b;
      if (a < far) far = a;
    }
  }
  if (dy === 0) {
    if (oy < box[base + 1]! || oy > box[base + 4]!) return -1;
  } else {
    const da: number = box[base + 1]! - oy;
    const db: number = box[base + 4]! - oy;
    const a: number = iyInf ? da / dy : da * iy;
    const b: number = iyInf ? db / dy : db * iy;
    if (a < b) {
      if (a > near) near = a;
      if (b < far) far = b;
    } else {
      if (b > near) near = b;
      if (a < far) far = a;
    }
  }
  if (dz === 0) {
    if (oz < box[base + 2]! || oz > box[base + 5]!) return -1;
  } else {
    const da: number = box[base + 2]! - oz;
    const db: number = box[base + 5]! - oz;
    const a: number = izInf ? da / dz : da * iz;
    const b: number = izInf ? db / dz : db * iz;
    if (a < b) {
      if (a > near) near = a;
      if (b < far) far = b;
    } else {
      if (b > near) near = b;
      if (a < far) far = a;
    }
  }
  const scaledNear: number = near * SLAB_NEAR_SCALE;
  const start: number = scaledNear > minimumTravel ? scaledNear : minimumTravel;
  return start <= far * SLAB_FAR_SCALE ? start : -1;
}
