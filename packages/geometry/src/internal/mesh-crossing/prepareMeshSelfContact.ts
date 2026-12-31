import type {
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieMeshFacingPair,
  IAutoMovieMeshSelfContact,
  IAutoMovieMeshSelfCrossingOptions,
} from "@automovie/interface";

import { sqrtMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";
import { refitRayHierarchyBoxes } from "../mesh-ray-query/refitRayHierarchyBoxes";
import { exactMeshGap } from "../mesh-separation/exactMeshGap";
import { prepareMeshGapFilter } from "../mesh-separation/prepareMeshGapFilter";
import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition/resolveMeshPhysicalVertices";
import { weldMeshVertices } from "../mesh-topology/physicalMeshPartition/weldMeshVertices";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { coplanarTrianglesOverlap } from "./coplanarTrianglesOverlap";
import { isOrdinaryCrossingExtent } from "./isOrdinaryCrossingExtent";
import { placeMovedVertices } from "./placeMovedVertices";
import { placedCoordinateRounding } from "./placedCoordinateRounding";
import { trianglesPierce } from "./trianglesPierce";
import { visitMeshSelfPairs } from "./visitMeshSelfPairs";

/**
 * Bind one mesh topology to a self-contact measurement of its posed positions.
 *
 * The SAH hierarchy is built once over the given positions; each
 * measurement refits its boxes to the posed positions bottom-up, as FCL refits
 * a moved model, and walks the tree against itself. From the third measurement
 * on, only the boxes over vertices that differ from the pose before are
 * refitted. For successive complete lists with unchanged predicates the
 * walk visits only pairs incident on changed triangles. A pair sharing a vertex or
 * a physical vertex (`resolveMeshPhysicalVertices`) is skipped, except that a
 * face listed twice, on the same three of them, overlaps itself. Every other
 * pair whose boxes meet is tested by the crossing query's strict predicate,
 * and, within `margin`, by whether the two faces point against each other and
 * lie within that distance. Compare the gap on the coordinate grid before
 * rounding the length for the caller.
 *
 * Two faces point against each other when the product of their normals is
 * negative. Each normal component is off by at most ten roundings of the squared
 * largest edge component `L`, so the rounded product has the exact sign wherever
 * the exact one exceeds `2^-45 L²M²`. Nearer to a right angle either answer can
 * come out, as the last bit of a coordinate already decides it there.
 *
 * With `stopAtFirst` a measurement ends at the first crossing it meets and
 * lists that one alone. The traversal order decides which one it is.
 *
 * @reference [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh): a hit given
 * to the caller while it traverses
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the refit of a
 * moved model
 */
export function prepareMeshSelfContact(
  mesh: IAutoMovieMesh,
  onPhysical?: (vertices: readonly number[]) => void,
): (
  positions: ArrayLike<number>,
  options?: IAutoMovieMeshSelfCrossingOptions,
  stopAtFirst?: boolean,
) => IAutoMovieMeshSelfContact {
  const indices: ArrayLike<number> = triangleIndicesOf(
    mesh,
    "Mesh self contact (complete triangle buffers)",
  );
  const physical: number[] =
    mesh.physicalVertices === undefined
      ? weldMeshVertices(mesh.positions, true).vertices
      : resolveMeshPhysicalVertices(mesh).vertices;
  // Precompute flat vertex-position offsets (`3 * index`) and welded physical
  // IDs per triangle corner so pair checks avoid double indirection.
  const indexCount: number = indices.length;
  const triCount: number = indexCount / 3;
  const triPos: Int32Array = new Int32Array(indexCount);
  const triPhys: Int32Array = new Int32Array(indexCount);
  for (let k: number = 0; k < indexCount; ++k) {
    const v: number = indices[k]!;
    triPos[k] = 3 * v;
    triPhys[k] = physical[v]!;
  }
  const built: IRayHierarchy = buildRayHierarchy(mesh.positions, indices);
  const tree: Pick<
    IRayHierarchy,
    "box" | "leftChild" | "rightChild" | "first" | "span" | "order"
  > = {
    box: built.box,
    leftChild: built.leftChild,
    rightChild: built.rightChild,
    first: built.first,
    span: built.span,
    order: built.order,
  };
  const length: number = mesh.positions.length;
  // From here on even the refit reads only private corner offsets and IDs.
  // The observer may now change either input array or prepare a nested query.
  onPhysical?.(physical);
  const nodeBoxLen: number = 6 * tree.leftChild.length;
  const triBoxLen: number = 2 * indexCount;
  // Instance-owned scratch buffers guarded against re-entrant callbacks.
  const sharedBounds: Float64Array = new Float64Array(triBoxLen);
  const sharedBox: Float64Array = new Float64Array(nodeBoxLen);
  let sharedNormals: Float64Array | undefined;
  let sharedNormalBounds: Float64Array | undefined;
  let inUse: boolean = false;
  // The pose that the shared boxes hold, kept from the second measurement on.
  let places: Float64Array | undefined;
  let moved: Uint8Array | undefined;
  let measured: boolean = false;
  let changedFaces: Uint8Array | undefined;
  let changedNodes: Uint8Array | undefined;
  let census: {
    readonly tolerance: number;
    readonly margin: number;
    readonly rounding: number;
    readonly rescaled: boolean;
    readonly crossings: readonly IAutoMovieMeshCrossing[];
    readonly facing: readonly IAutoMovieMeshFacingPair[];
  } | undefined;

  /**
   * Move the shared boxes to a pose. A reader asked once copies and compares
   * nothing. Later poses are compared with the one before, and only the leaves
   * of the vertices that differ are read again.
   */
  function refitShared(positions: ArrayLike<number>, retain: boolean): number {
    // With more coordinates than the corners of its faces, comparing would
    // read more than a whole refit does.
    if ((!measured && !retain) || length > 3 * indexCount) {
      measured = true;
      refitRayHierarchyBoxes(tree, positions, triPos, sharedBounds, sharedBox, undefined, 1);
      return length / 3;
    }
    // A pose that fails while it is read leaves nothing to compare with.
    const known: Float64Array | undefined = places;
    places = undefined;
    const next: Float64Array = known ?? new Float64Array(length);
    moved ??= new Uint8Array(length / 3);
    const count: number = placeMovedVertices(positions, next, moved);
    if (known === undefined || count > 0)
      refitRayHierarchyBoxes(
        tree,
        next,
        triPos,
        sharedBounds,
        sharedBox,
        undefined,
        1,
        known === undefined || count === moved.length ? undefined : moved,
      );
    measured = true;
    places = next;
    return known === undefined ? moved.length : count;
  }

  return (
    positions: ArrayLike<number>,
    options?: IAutoMovieMeshSelfCrossingOptions,
    stopAtFirst: boolean = false,
  ): IAutoMovieMeshSelfContact => {
    if (positions.length !== length)
      throw new Error(
        "Mesh self contact needs the vertex count of its prepared mesh.",
      );
    const tolerance: number = options?.interiorTolerance ?? 0;
    if (tolerance < 0 || tolerance >= 0.5)
      throw new Error("Mesh self contact interior tolerance needs a [0, 0.5) value.");
    const margin: number = options?.margin ?? 0;
    const onFacing: IAutoMovieMeshSelfCrossingOptions["onFacing"] = options?.onFacing;
    if (margin < 0)
      throw new Error("Mesh self contact needs a nonnegative margin.");
    const margin2: number = margin * margin;

    const reentrant: boolean = inUse;
    const prior = reentrant ? undefined : census;
    if (!reentrant) {
      inUse = true;
      // Until this measurement completes, a failed read or callback can
      // leave either the coordinates or the boxes ahead of the old list.
      census = undefined;
    }
    try {
      const bounds: Float64Array = reentrant
        ? new Float64Array(triBoxLen)
        : sharedBounds;
      const box: Float64Array = reentrant
        ? refitRayHierarchyBoxes(tree, positions, triPos, bounds, undefined, undefined, 1)
        : sharedBox;
      const count = reentrant ? length / 3 : refitShared(positions, options?.retain === true);
      const complete = !reentrant && !stopAtFirst && onFacing === undefined && places !== undefined;
      const previous = complete && prior && prior.margin === margin && prior.tolerance === tolerance
        ? prior : undefined;
      if (previous && count === 0) {
        census = previous;
        return {
          crossings: previous.crossings.map((pair) => ({ ...pair })),
          facing: previous.facing.map((pair) => ({ ...pair })),
        };
      }
      // A retained list must describe the same pose that set the moved flags.
      // Streaming and first-hit requests continue to read the supplied buffer.
      const current: ArrayLike<number> = complete ? places! : positions;
      // The root box holds the largest coordinate that entered the pose.
      let reach: number = 0;
      if (triCount > 0)
        for (let k: number = 0; k < 6; ++k)
          reach = Math.max(reach, Math.abs(box[k]!));
      const rounding: number = placedCoordinateRounding(reach);
      const gap: number = 2 * rounding;
      const apart: number = Math.max(margin, gap);
      // A contact margin admits disjoint boxes. Those pairs can only face
      // each other, so read the two winding normals before loading corners.
      let normals: Float64Array;
      let normalBounds: Float64Array | undefined;
      // Whether some normal has lost its length and keeps its direction alone.
      let rescaled: boolean = false;
      if (margin > 0) {
        if (reentrant) {
          normals = new Float64Array(indexCount);
        } else {
          sharedNormals ??= new Float64Array(indexCount);
          normals = sharedNormals;
          if (margin > gap) {
            sharedNormalBounds ??= new Float64Array(nodeBoxLen);
            normalBounds = sharedNormalBounds;
          }
        }
        for (let t: number = 0; t < triCount; ++t) {
          const i: number = 3 * t;
          const a: number = triPos[i]!;
          const b: number = triPos[i + 1]!;
          const c: number = triPos[i + 2]!;
          const x: number = current[a]!;
          const y: number = current[a + 1]!;
          const z: number = current[a + 2]!;
          let ux: number = current[b]! - x;
          let uy: number = current[b + 1]! - y;
          let uz: number = current[b + 2]! - z;
          let vx: number = current[c]! - x;
          let vy: number = current[c + 1]! - y;
          let vz: number = current[c + 2]! - z;
          let longest: number = Math.max(
            Math.abs(ux), Math.abs(uy), Math.abs(uz),
            Math.abs(vx), Math.abs(vy), Math.abs(vz),
          );
          // Two normals multiply four lengths. Only the sign of that product is
          // read, so a tiny or huge face takes edges of about unit length.
          if (longest > 0 && !isOrdinaryCrossingExtent(longest)) {
            rescaled = true;
            // Detects a difference of far corners beyond binary64.
            if (longest === Infinity) {
              ux = current[b]! / 4 - x / 4;
              uy = current[b + 1]! / 4 - y / 4;
              uz = current[b + 2]! / 4 - z / 4;
              vx = current[c]! / 4 - x / 4;
              vy = current[c + 1]! / 4 - y / 4;
              vz = current[c + 2]! / 4 - z / 4;
              longest = Math.max(
                Math.abs(ux), Math.abs(uy), Math.abs(uz),
                Math.abs(vx), Math.abs(vy), Math.abs(vz),
              );
            }
            ux /= longest;
            uy /= longest;
            uz /= longest;
            vx /= longest;
            vy /= longest;
            vz /= longest;
          }
          const nx: number = uy * vz - uz * vy;
          const ny: number = uz * vx - ux * vz;
          const nz: number = ux * vy - uy * vx;
          normals[i] = nx;
          normals[i + 1] = ny;
          normals[i + 2] = nz;
        }
      } else {
        normals = new Float64Array(0);
      }

      const here: number[][] = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      const there: number[][] = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      const flatHere: Float64Array = new Float64Array(9);
      const flatThere: Float64Array = new Float64Array(9);
      let pastMargin: ReturnType<typeof prepareMeshGapFilter> | undefined;
      const margin2Slack: number =
        margin2 + roundingBound(8, margin2) + 8 * Number.MIN_VALUE;
      const hasNormals: boolean = margin > 0;
      const crossings: IAutoMovieMeshCrossing[] = [];
      const facing: IAutoMovieMeshFacingPair[] = [];
      let changed: Uint8Array | undefined;
      // A remote edit can change the coplanarity allowance or disable the
      // separating-plane filter for every pair. Both are global inputs.
      if (previous && previous.rounding === rounding && previous.rescaled === rescaled &&
        moved && count < moved.length) {
        changedFaces ??= new Uint8Array(triCount);
        changed = changedFaces;
        changedNodes ??= new Uint8Array(tree.leftChild.length);
        for (let t = 0; t < triCount; ++t) {
          const i = 3 * t;
          changed[t] = moved[triPos[i]! / 3]! | moved[triPos[i + 1]! / 3]! |
            moved[triPos[i + 2]! / 3]!;
        }
        for (const pair of previous.crossings)
          if (!changed[pair.triangle] && !changed[pair.other]) crossings.push({ ...pair });
        for (const pair of previous.facing)
          if (!changed[pair.triangle] && !changed[pair.other]) facing.push({ ...pair });
      }

      function loadFlat(triangle: number, flat: Float64Array): void {
        const ti: number = 3 * triangle;
        const p0: number = triPos[ti]!;
        const p1: number = triPos[ti + 1]!;
        const p2: number = triPos[ti + 2]!;
        flat[0] = current[p0]!;
        flat[1] = current[p0 + 1]!;
        flat[2] = current[p0 + 2]!;
        flat[3] = current[p1]!;
        flat[4] = current[p1 + 1]!;
        flat[5] = current[p1 + 2]!;
        flat[6] = current[p2]!;
        flat[7] = current[p2 + 1]!;
        flat[8] = current[p2 + 2]!;
      }

      function copyFlatToNested(flat: Float64Array, nested: number[][]): void {
        const c0: number[] = nested[0]!;
        const c1: number[] = nested[1]!;
        const c2: number[] = nested[2]!;
        c0[0] = flat[0]!;
        c0[1] = flat[1]!;
        c0[2] = flat[2]!;
        c1[0] = flat[3]!;
        c1[1] = flat[4]!;
        c1[2] = flat[5]!;
        c2[0] = flat[6]!;
        c2[1] = flat[7]!;
        c2[2] = flat[8]!;
      }

      // Separating-plane early rejection for overlapping-AABB pairs (Moller
      // 1997): if all three corners of one triangle lie on one side of the
      // other's plane by more than rounding can produce, neither piercing nor
      // coplanar overlap is possible. A volume of six times a tetrahedron
      // within a cube of edge R changes by at most 24 R^2 for each metre its
      // corners move on each axis, and its own evaluation is off by at most
      // 42 R^3 roundings, which is below 11 R^2 times the coordinate rounding.
      // Where a volume could underflow or overflow, or a normal keeps no length,
      // the exact signs decide.
      function planeSeparatedFlat(
        a: Float64Array,
        b: Float64Array,
        triA: number,
        triB: number,
        extent: number,
      ): boolean {
        if (rescaled || !isOrdinaryCrossingExtent(extent)) return false;
        const sep: number = 40 * rounding * extent * extent;
        const a0x: number = a[0]!;
        const a0y: number = a[1]!;
        const a0z: number = a[2]!;
        const b0x: number = b[0]!;
        const b0y: number = b[1]!;
        const b0z: number = b[2]!;
        let nx: number;
        let ny: number;
        let nz: number;
        if (hasNormals) {
          const na: number = 3 * triA;
          nx = normals[na]!;
          ny = normals[na + 1]!;
          nz = normals[na + 2]!;
        } else {
          const ux: number = a[3]! - a0x;
          const uy: number = a[4]! - a0y;
          const uz: number = a[5]! - a0z;
          const vx: number = a[6]! - a0x;
          const vy: number = a[7]! - a0y;
          const vz: number = a[8]! - a0z;
          nx = uy * vz - uz * vy;
          ny = uz * vx - ux * vz;
          nz = ux * vy - uy * vx;
        }
        const d0: number = (b0x -
          a0x) * nx +
          (b0y -
          a0y) * ny +
          (b0z -
          a0z) * nz;
        const d1: number = (b[3]! -
          a0x) * nx +
          (b[4]! -
          a0y) * ny +
          (b[5]! -
          a0z) * nz;
        const d2: number = (b[6]! -
          a0x) * nx +
          (b[7]! -
          a0y) * ny +
          (b[8]! -
          a0z) * nz;
        if (
          (d0 > sep &&
          d1 > sep &&
          d2 > sep) ||
          (d0 < -sep &&
          d1 < -sep &&
          d2 < -sep)
        )
          return true;
        let mx: number;
        let my: number;
        let mz: number;
        if (hasNormals) {
          const nb: number = 3 * triB;
          mx = normals[nb]!;
          my = normals[nb + 1]!;
          mz = normals[nb + 2]!;
        } else {
          const wx: number = b[3]! - b0x;
          const wy: number = b[4]! - b0y;
          const wz: number = b[5]! - b0z;
          const qx: number = b[6]! - b0x;
          const qy: number = b[7]! - b0y;
          const qz: number = b[8]! - b0z;
          mx = wy * qz - wz * qy;
          my = wz * qx - wx * qz;
          mz = wx * qy - wy * qx;
        }
        const e0: number = (a0x -
          b0x) * mx +
          (a0y -
          b0y) * my +
          (a0z -
          b0z) * mz;
        const e1: number = (a[3]! -
          b0x) * mx +
          (a[4]! -
          b0y) * my +
          (a[5]! -
          b0z) * mz;
        const e2: number = (a[6]! -
          b0x) * mx +
          (a[7]! -
          b0y) * my +
          (a[8]! -
          b0z) * mz;
        return (
          (e0 > sep &&
            e1 > sep &&
            e2 > sep) ||
            (e0 < -sep &&
            e1 < -sep &&
            e2 < -sep)
        );
      }

      visitMeshSelfPairs(tree, box, margin, gap, (
        s: number,
        t: number,
      ): boolean => {
        const sp: number = 6 * s;
        const tp: number = 6 * t;
        const sx0: number = bounds[sp]!;
        const sx1: number = bounds[sp + 3]!;
        const tx0: number = bounds[tp]!;
        const tx1: number = bounds[tp + 3]!;
        if (sx0 - apart > tx1 || tx0 - apart > sx1) return false;
        const sy0: number = bounds[sp + 1]!;
        const sy1: number = bounds[sp + 4]!;
        const ty0: number = bounds[tp + 1]!;
        const ty1: number = bounds[tp + 4]!;
        if (sy0 - apart > ty1 || ty0 - apart > sy1) return false;
        const sz0: number = bounds[sp + 2]!;
        const sz1: number = bounds[sp + 5]!;
        const tz0: number = bounds[tp + 2]!;
        const tz1: number = bounds[tp + 5]!;
        if (sz0 - apart > tz1 || tz0 - apart > sz1) return false;

        const overlap: boolean =
          sx0 - gap <= tx1 &&
          tx0 - gap <= sx1 &&
          sy0 - gap <= ty1 &&
          ty0 - gap <= sy1 &&
          sz0 - gap <= tz1 &&
          tz0 - gap <= sz1;
        const opposed: boolean =
          hasNormals &&
          normals[3 * s]! * normals[3 * t]! +
            normals[3 * s + 1]! * normals[3 * t + 1]! +
            normals[3 * s + 2]! * normals[3 * t + 2]! <
            0;
        if (!overlap) {
          if (!opposed) return false;
          const dx: number = sx0 > tx1 ? sx0 - tx1 : tx0 > sx1 ? tx0 - sx1 : 0;
          const dy: number = sy0 > ty1 ? sy0 - ty1 : ty0 > sy1 ? ty0 - sy1 : 0;
          const dz: number = sz0 > tz1 ? sz0 - tz1 : tz0 > sz1 ? tz0 - sz1 : 0;
          if (dx * dx + dy * dy + dz * dz > margin2Slack) return false;
        }

        const si: number = 3 * s;
        const ti: number = 3 * t;
        const s0: number = triPhys[si]!;
        const s1: number = triPhys[si + 1]!;
        const s2: number = triPhys[si + 2]!;
        const t0: number = triPhys[ti]!;
        const t1: number = triPhys[ti + 1]!;
        const t2: number = triPhys[ti + 2]!;
        if (
          s0 === t0 || s0 === t1 || s0 === t2 ||
          s1 === t0 || s1 === t1 || s1 === t2 ||
          s2 === t0 || s2 === t1 || s2 === t2
        ) {
          if (
            s0 !== s1 && s1 !== s2 && s2 !== s0 &&
            (s0 === t0 || s0 === t1 || s0 === t2) &&
            (s1 === t0 || s1 === t1 || s1 === t2) &&
            (s2 === t0 || s2 === t1 || s2 === t2)
          ) {
            crossings.push({
              triangle: Math.min(s, t), other: Math.max(s, t), coplanar: true,
            });
            return stopAtFirst;
          }
          return false;
        }

        const triangle: number = s < t ? s : t;
        const other: number = s < t ? t : s;
        loadFlat(triangle, flatHere);
        loadFlat(other, flatThere);
        const extent: number = Math.max(
          (sx1 > tx1 ? sx1 : tx1) - (sx0 < tx0 ? sx0 : tx0),
          (sy1 > ty1 ? sy1 : ty1) - (sy0 < ty0 ? sy0 : ty0),
          (sz1 > tz1 ? sz1 : tz1) - (sz0 < tz0 ? sz0 : tz0),
        );
        if (
          overlap &&
          !planeSeparatedFlat(flatHere, flatThere, triangle, other, extent)
        ) {
          copyFlatToNested(flatHere, here);
          copyFlatToNested(flatThere, there);
          if (trianglesPierce(here, there, tolerance)) {
            crossings.push({ triangle, other, coplanar: false });
            return stopAtFirst;
          }
          if (coplanarTrianglesOverlap(here, there, rounding)) {
            crossings.push({ triangle, other, coplanar: true });
            return stopAtFirst;
          }
        }
        if (!opposed) return false;
        // A separating plane can rule out a pair. Skip that search if even
        // the diagonal of the enclosing cube lies within the margin, or if
        // the packed projection itself would require the exact grid.
        if (2 * extent > margin && isOrdinaryCrossingExtent(extent)) {
          pastMargin ??= prepareMeshGapFilter();
          if (pastMargin(flatHere, flatThere, margin2Slack, undefined, 0, 0)) return false;
        }
        // Both squares use the same unit. A finite margin may have a square
        // outside binary64, and rounding a longer gap can give the margin.
        const limit: number = margin === Infinity ? 0 : margin;
        const pair = exactMeshGap(flatHere, flatThere, limit, 0, false);
        if (margin < Infinity && pair.squared > pair.radius * pair.radius) return false;
        const distance: number = sqrtMotionKeyFraction({
          numerator: pair.squared,
          denominator: pair.denominator * pair.denominator,
        }, 0);
        // Streaming a dense contact avoids a quadratic witness list.
        if (onFacing === undefined)
          facing.push({ triangle, other, distance });
        else onFacing(triangle, other, distance);
        return false;
      }, normals, normalBounds, changed, changedNodes);

      function byPair(
        a: Pick<IAutoMovieMeshCrossing, "triangle" | "other">,
        b: Pick<IAutoMovieMeshCrossing, "triangle" | "other">,
      ): number {
        return a.triangle - b.triangle || a.other - b.other;
      }
      crossings.sort(byPair);
      facing.sort(byPair);
      // Keep at most linear private storage. The returned arrays and their
      // records remain independent of the reader even when edited in place.
      if (complete && crossings.length + facing.length <= triCount)
        census = {
          tolerance, margin, rounding, rescaled,
          crossings: crossings.map((pair) => ({ ...pair })),
          facing: facing.map((pair) => ({ ...pair })),
        };
      return { crossings, facing };
    } finally {
      if (!reentrant) inUse = false;
    }
  };
}
