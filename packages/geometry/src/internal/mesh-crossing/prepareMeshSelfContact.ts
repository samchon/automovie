import type {
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieMeshFacingPair,
  IAutoMovieMeshSelfContact,
  IAutoMovieMeshSelfCrossingOptions,
} from "@automovie/interface";

import { refitRayHierarchyBoxes } from "../mesh-ray-query/refitRayHierarchyBoxes";
import { triangleDistance2 } from "../mesh-separation/triangleDistance2";
import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition/resolveMeshPhysicalVertices";
import { weldMeshVertices } from "../mesh-topology/physicalMeshPartition/weldMeshVertices";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { COPLANAR_AXIS_GAP } from "./COPLANAR_AXIS_GAP";
import { COPLANAR_DISTANCE } from "./COPLANAR_DISTANCE";
import { coplanarTrianglesOverlap } from "./coplanarTrianglesOverlap";
import { trianglesPierce } from "./trianglesPierce";
import { visitMeshSelfPairs } from "./visitMeshSelfPairs";

/**
 * Bind one mesh topology to a self-contact measurement of its posed positions.
 *
 * The SAH hierarchy is built once over the given positions; each
 * measurement refits its boxes to the posed positions bottom-up, as FCL refits
 * a moved model, and walks the tree against itself. A pair sharing a vertex or
 * a physical vertex (`resolveMeshPhysicalVertices`) is skipped. Every other
 * pair whose boxes meet is tested by the crossing query's strict predicate,
 * and, within `margin`, by whether the two faces point against each other and
 * lie within that distance (`triangleDistance2`).
 */
export function prepareMeshSelfContact(
  mesh: IAutoMovieMesh,
  onPhysical?: (vertices: readonly number[]) => void,
): (
  positions: ArrayLike<number>,
  options?: IAutoMovieMeshSelfCrossingOptions,
) => IAutoMovieMeshSelfContact {
  const indices: number[] = triangleIndicesOf(
    mesh,
    "Mesh self contact (complete triangle buffers)",
  );
  const physical: number[] =
    mesh.physicalVertices === undefined
      ? weldMeshVertices(mesh.positions, true).vertices
      : resolveMeshPhysicalVertices(mesh).vertices;
  const identity: Int32Array = Int32Array.from(physical);
  // The query keeps only its private dense copy. The observer sees the
  // original resolver output and cannot mutate the hierarchy's partition.
  onPhysical?.(physical);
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
  const nodeBoxLen: number = 6 * tree.leftChild.length;
  const triBoxLen: number = 2 * indices.length;
  // Instance-owned scratch buffers guarded against re-entrant callbacks.
  const sharedBounds: Float64Array = new Float64Array(triBoxLen);
  const sharedBox: Float64Array = new Float64Array(nodeBoxLen);
  let sharedNormals: Float64Array | undefined;
  let sharedNormalBounds: Float64Array | undefined;
  let inUse: boolean = false;
  const SEP_MARGIN: number = 2 * COPLANAR_DISTANCE;

  return (
    positions: ArrayLike<number>,
    options?: IAutoMovieMeshSelfCrossingOptions,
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
    if (!reentrant) inUse = true;
    try {
      const bounds: Float64Array = reentrant
        ? new Float64Array(triBoxLen)
        : sharedBounds;
      const box: Float64Array = refitRayHierarchyBoxes(
        tree,
        positions,
        indices,
        bounds,
        reentrant ? undefined : sharedBox,
      );
      // A contact margin admits disjoint boxes. Those pairs can only face
      // each other, so read the two winding normals before loading corners.
      let normals: Float64Array;
      let normalBounds: Float64Array | undefined;
      if (margin > 0) {
        if (reentrant) {
          normals = new Float64Array(indices.length);
        } else {
          sharedNormals ??= new Float64Array(indices.length);
          normals = sharedNormals;
          if (margin > COPLANAR_AXIS_GAP) {
            sharedNormalBounds ??= new Float64Array(nodeBoxLen);
            normalBounds = sharedNormalBounds;
          }
        }
        for (let i: number = 0; i < normals.length; i += 3) {
          const a: number = 3 * indices[i]!;
          const b: number = 3 * indices[i + 1]!;
          const c: number = 3 * indices[i + 2]!;
          const x: number = positions[a]!;
          const y: number = positions[a + 1]!;
          const z: number = positions[a + 2]!;
          const ux: number = positions[b]! - x;
          const uy: number = positions[b + 1]! - y;
          const uz: number = positions[b + 2]! - z;
          const vx: number = positions[c]! - x;
          const vy: number = positions[c + 1]! - y;
          const vz: number = positions[c + 2]! - z;
          normals[i] = uy * vz - uz * vy;
          normals[i + 1] = uz * vx - ux * vz;
          normals[i + 2] = ux * vy - uy * vx;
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
      const flatHere: Float64Array | undefined =
        margin > 0 ? new Float64Array(9) : undefined;
      const flatThere: Float64Array | undefined =
        margin > 0 ? new Float64Array(9) : undefined;
      const distScratch: Float64Array | undefined =
        margin > 0 ? new Float64Array(3) : undefined;
      const margin2Slack: number = margin2 * (1 + 1e-12);
      const hasNormals: boolean = margin > 0;
      const crossings: IAutoMovieMeshCrossing[] = [];
      const facing: IAutoMovieMeshFacingPair[] = [];

      function load(
        triangle: number,
        corners: number[][] | undefined,
        flat: Float64Array | undefined,
      ): void {
        const ti: number = 3 * triangle;
        const p0: number = 3 * indices[ti]!;
        const p1: number = 3 * indices[ti + 1]!;
        const p2: number = 3 * indices[ti + 2]!;
        const x0: number = positions[p0]!;
        const y0: number = positions[p0 + 1]!;
        const z0: number = positions[p0 + 2]!;
        const x1: number = positions[p1]!;
        const y1: number = positions[p1 + 1]!;
        const z1: number = positions[p1 + 2]!;
        const x2: number = positions[p2]!;
        const y2: number = positions[p2 + 1]!;
        const z2: number = positions[p2 + 2]!;
        if (corners !== undefined) {
          const c0: number[] = corners[0]!;
          const c1: number[] = corners[1]!;
          const c2: number[] = corners[2]!;
          c0[0] = x0; c0[1] = y0; c0[2] = z0;
          c1[0] = x1; c1[1] = y1; c1[2] = z1;
          c2[0] = x2; c2[1] = y2; c2[2] = z2;
        }
        if (flat !== undefined) {
          flat[0] = x0; flat[1] = y0; flat[2] = z0;
          flat[3] = x1; flat[4] = y1; flat[5] = z1;
          flat[6] = x2; flat[7] = y2; flat[8] = z2;
        }
      }

      // Exact separating-plane early rejection for overlapping-AABB pairs
      // (Moller 1997): if all three corners of one triangle lie strictly on one
      // side of the other's plane beyond 2 * COPLANAR_DISTANCE, neither
      // piercing nor coplanar overlap is possible.
      function planeSeparated(
        a: number[][],
        b: number[][],
        triA: number,
        triB: number,
      ): boolean {
        const a0: number[] = a[0]!;
        const a1: number[] = a[1]!;
        const a2: number[] = a[2]!;
        const b0: number[] = b[0]!;
        const b1: number[] = b[1]!;
        const b2: number[] = b[2]!;
        const a0x: number = a0[0]!;
        const a0y: number = a0[1]!;
        const a0z: number = a0[2]!;
        let nx: number;
        let ny: number;
        let nz: number;
        if (hasNormals) {
          const na: number = 3 * triA;
          nx = normals[na]!;
          ny = normals[na + 1]!;
          nz = normals[na + 2]!;
        } else {
          const ux: number = a1[0]! - a0x;
          const uy: number = a1[1]! - a0y;
          const uz: number = a1[2]! - a0z;
          const vx: number = a2[0]! - a0x;
          const vy: number = a2[1]! - a0y;
          const vz: number = a2[2]! - a0z;
          nx = uy * vz - uz * vy;
          ny = uz * vx - ux * vz;
          nz = ux * vy - uy * vx;
        }
        const nLen: number = Math.hypot(nx, ny, nz);
        if (nLen >= 1e-15) {
          const sep: number = SEP_MARGIN * nLen;
          const d0: number = (b0[0]! - a0x) * nx + (b0[1]! - a0y) * ny + (b0[2]! - a0z) * nz;
          const d1: number = (b1[0]! - a0x) * nx + (b1[1]! - a0y) * ny + (b1[2]! - a0z) * nz;
          const d2: number = (b2[0]! - a0x) * nx + (b2[1]! - a0y) * ny + (b2[2]! - a0z) * nz;
          if ((d0 > sep && d1 > sep && d2 > sep) || (d0 < -sep && d1 < -sep && d2 < -sep))
            return true;
        }
        const b0x: number = b0[0]!;
        const b0y: number = b0[1]!;
        const b0z: number = b0[2]!;
        let mx: number;
        let my: number;
        let mz: number;
        if (hasNormals) {
          const nb: number = 3 * triB;
          mx = normals[nb]!;
          my = normals[nb + 1]!;
          mz = normals[nb + 2]!;
        } else {
          const wx: number = b1[0]! - b0x;
          const wy: number = b1[1]! - b0y;
          const wz: number = b1[2]! - b0z;
          const qx: number = b2[0]! - b0x;
          const qy: number = b2[1]! - b0y;
          const qz: number = b2[2]! - b0z;
          mx = wy * qz - wz * qy;
          my = wz * qx - wx * qz;
          mz = wx * qy - wy * qx;
        }
        const mLen: number = Math.hypot(mx, my, mz);
        if (mLen >= 1e-15) {
          const sep: number = SEP_MARGIN * mLen;
          const e0: number = (a0x - b0x) * mx + (a0y - b0y) * my + (a0z - b0z) * mz;
          const e1: number = (a1[0]! - b0x) * mx + (a1[1]! - b0y) * my + (a1[2]! - b0z) * mz;
          const e2: number = (a2[0]! - b0x) * mx + (a2[1]! - b0y) * my + (a2[2]! - b0z) * mz;
          if ((e0 > sep && e1 > sep && e2 > sep) || (e0 < -sep && e1 < -sep && e2 < -sep))
            return true;
        }
        return false;
      }

      visitMeshSelfPairs(tree, box, margin, (s: number, t: number): void => {
        const sp: number = 6 * s;
        const tp: number = 6 * t;
        const sx0: number = bounds[sp]!;
        const sx1: number = bounds[sp + 3]!;
        const tx0: number = bounds[tp]!;
        const tx1: number = bounds[tp + 3]!;
        if (sx0 - margin > tx1 || tx0 - margin > sx1) return;
        const sy0: number = bounds[sp + 1]!;
        const sy1: number = bounds[sp + 4]!;
        const ty0: number = bounds[tp + 1]!;
        const ty1: number = bounds[tp + 4]!;
        if (sy0 - margin > ty1 || ty0 - margin > sy1) return;
        const sz0: number = bounds[sp + 2]!;
        const sz1: number = bounds[sp + 5]!;
        const tz0: number = bounds[tp + 2]!;
        const tz1: number = bounds[tp + 5]!;
        if (sz0 - margin > tz1 || tz0 - margin > sz1) return;

        const overlap: boolean =
          sx0 - COPLANAR_AXIS_GAP <= tx1 &&
          tx0 - COPLANAR_AXIS_GAP <= sx1 &&
          sy0 - COPLANAR_AXIS_GAP <= ty1 &&
          ty0 - COPLANAR_AXIS_GAP <= sy1 &&
          sz0 - COPLANAR_AXIS_GAP <= tz1 &&
          tz0 - COPLANAR_AXIS_GAP <= sz1;
        const opposed: boolean =
          hasNormals &&
          normals[3 * s]! * normals[3 * t]! +
            normals[3 * s + 1]! * normals[3 * t + 1]! +
            normals[3 * s + 2]! * normals[3 * t + 2]! <
            0;
        if (!overlap) {
          if (!opposed) return;
          const dx: number = sx0 > tx1 ? sx0 - tx1 : tx0 > sx1 ? tx0 - sx1 : 0;
          const dy: number = sy0 > ty1 ? sy0 - ty1 : ty0 > sy1 ? ty0 - sy1 : 0;
          const dz: number = sz0 > tz1 ? sz0 - tz1 : tz0 > sz1 ? tz0 - sz1 : 0;
          if (dx * dx + dy * dy + dz * dz > margin2Slack) return;
        }

        const si: number = 3 * s;
        const ti: number = 3 * t;
        const s0: number = identity[indices[si]!]!;
        const s1: number = identity[indices[si + 1]!]!;
        const s2: number = identity[indices[si + 2]!]!;
        const t0: number = identity[indices[ti]!]!;
        const t1: number = identity[indices[ti + 1]!]!;
        const t2: number = identity[indices[ti + 2]!]!;
        if (
          s0 === t0 || s0 === t1 || s0 === t2 ||
          s1 === t0 || s1 === t1 || s1 === t2 ||
          s2 === t0 || s2 === t1 || s2 === t2
        )
          return;

        const triangle: number = s < t ? s : t;
        const other: number = s < t ? t : s;
        load(triangle, overlap ? here : undefined, opposed ? flatHere : undefined);
        load(other, overlap ? there : undefined, opposed ? flatThere : undefined);
        if (overlap && !planeSeparated(here, there, triangle, other)) {
          if (trianglesPierce(here, there, tolerance)) {
            crossings.push({ triangle, other, coplanar: false });
            return;
          }
          if (coplanarTrianglesOverlap(here, there)) {
            crossings.push({ triangle, other, coplanar: true });
            return;
          }
        }
        if (!opposed) return;
        const distance2: number = triangleDistance2(
          flatHere!,
          flatThere!,
          distScratch,
        );
        if (distance2 <= margin2) {
          // As in three-mesh-bvh's bvhcast, dispatch a hit while traversing.
          // Consumers reducing a dense contact avoid a quadratic witness list.
          // https://github.com/gkjohnson/three-mesh-bvh/blob/6b3a1aaff80b1a84c2f06f7a2ec3cae0160b1425/src/core/MeshBVH.js#L679-L696
          const distance: number = Math.sqrt(distance2);
          if (onFacing === undefined) facing.push({ triangle, other, distance });
          else onFacing(triangle, other, distance);
        }
      }, normals, normalBounds);

      function byPair(
        a: Pick<IAutoMovieMeshCrossing, "triangle" | "other">,
        b: Pick<IAutoMovieMeshCrossing, "triangle" | "other">,
      ): number {
        return a.triangle - b.triangle || a.other - b.other;
      }
      crossings.sort(byPair);
      facing.sort(byPair);
      return { crossings, facing };
    } finally {
      if (!reentrant) inUse = false;
    }
  };
}
