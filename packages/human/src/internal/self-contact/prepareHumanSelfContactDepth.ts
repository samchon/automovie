import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { buildHumanContactBuckets } from "./buildHumanContactBuckets";
import { closestHumanTrianglePoint } from "./closestHumanTrianglePoint";
import type { IHumanContactBucket } from "./IHumanContactBucket";
import type { IHumanSelfContactTopology } from "./IHumanSelfContactTopology";

/**
 * Prepare the depth reading of self-contact: how deep the deepest vertex of
 * either region of a crossing pair lies inside the other.
 *
 * A region's vertices behind the other region form a pocket the crossing
 * triangles enclose. The pocket is flooded from the corners of the region's
 * crossing triangles that lie behind the triangle they cross, along the
 * region's edges, while a vertex's closest point on the other region faces
 * it from behind. A closest point on the other region's open rim cannot
 * establish an interior. Its lateral gap is not a depth. Within one region the
 * pocket cannot be told from the sheet that encloses it, so a region's
 * crossing of itself reads, for each crossing, the corners of either triangle
 * behind the other by their distance to it, takes the shallower triangle's,
 * since a far corner behind a crossed triangle's plane need not lie behind
 * the surface, and keeps the deepest crossing.
 *
 * The search follows vertices within `reachLimit` of the crossing bounds. The
 * nearest point itself can lie anywhere on the opposing region. A region
 * builds its posed boxes on the first search and shares them across all
 * crossing pairs in this measurement. No box survives a subsequent pose.
 */
export function prepareHumanSelfContactDepth(
  input: IHumanSelfContactTopology,
): (positions: ArrayLike<number>) => (
  low: number,
  high: number,
  crossings: readonly number[],
) => number {
  const {
    indices,
    triangleRegions,
    vertexRegions,
    representatives,
    offsets,
    corners,
    regionTriangles,
  } = input;
  // Follow a pocket up to four times the skin's give beyond the crossings.
  const reachLimit: number = 4 * AutoMovieEngineFilmTolerance.SELF;
  const vertexCount: number = representatives.length;
  const seen: Int32Array = new Int32Array(vertexCount);
  let stamp: number = 0;
  const normal: Float64Array = new Float64Array(3);
  const closest: Float64Array = new Float64Array(6);

  function neighbour(corner: number, step: number): number {
    const slot: number = corner % 3;
    return representatives[indices[corner - slot + (slot + step) % 3]!]!;
  }

  // At a vertex, every incident face ties. The first triangle can have
  // two shared edges even on a rim. In a closed fan every spoke has two
  // incident faces from the same region.
  const spokes: Map<number, number> = new Map();
  function openFan(vertex: number, region: number): boolean {
    spokes.clear();
    for (let at: number = offsets[vertex]!; at < offsets[vertex + 1]!; ++at) {
      const corner: number = corners[at]!;
      if (triangleRegions[Math.floor(corner / 3)] !== region) continue;
      for (let step: number = 1; step <= 2; ++step) {
        const next: number = neighbour(corner, step);
        spokes.set(next, (spokes.get(next) ?? 0) + 1);
      }
    }
    for (const count of spokes.values()) if (count !== 2) return true;
    return false;
  }

  // VCGLib AlignPair rejects projections onto border edges by their
  // opposite barycentric coordinate. Ericson's edge regions give exact
  // zero weights. Test incidence on the physical seam representatives.
  // https://github.com/cnr-isti-vclab/vcglib/blob/c3410d88322d43a84b312620bf372f14afaebf86/vcg/complex/algorithms/align_pair.h#L701-L706
  function onRim(t: number, mask: number): boolean {
    if (mask === 0) return false;
    const region: number = triangleRegions[t]!;
    // Two zero barycentric weights locate the remaining vertex.
    if ((mask & (mask - 1)) !== 0) {
      let slot: number = 0;
      while ((mask & (1 << slot)) !== 0) ++slot;
      return openFan(representatives[indices[3 * t + slot]!]!, region);
    }
    for (let edge: number = 0; edge < 3; ++edge) {
      if ((mask & (1 << edge)) === 0) continue;
      const a: number = neighbour(3 * t + edge, 1);
      const b: number = neighbour(3 * t + edge, 2);
      let shared: boolean = false;
      for (let at: number = offsets[a]!; at < offsets[a + 1]!; ++at) {
        const corner: number = corners[at]!;
        const other: number = Math.floor(corner / 3);
        if (other === t || triangleRegions[other] !== region) continue;
        if (neighbour(corner, 1) === b || neighbour(corner, 2) === b) {
          shared = true;
          break;
        }
      }
      if (!shared) return true;
    }
    return false;
  }

  /** Unit normal of triangle `t` under `positions`, written to `normal`. */
  function triangleNormal(positions: ArrayLike<number>, t: number): void {
    const a: number = 3 * indices[3 * t]!;
    const b: number = 3 * indices[3 * t + 1]!;
    const c: number = 3 * indices[3 * t + 2]!;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const length: number = Math.hypot(nx, ny, nz);
    normal[0] = length === 0 ? 0 : nx / length;
    normal[1] = length === 0 ? 0 : ny / length;
    normal[2] = length === 0 ? 0 : nz / length;
  }

  /** Signed distance of vertex `v` from triangle `t`'s plane. */
  function behind(positions: ArrayLike<number>, v: number, t: number): number {
    triangleNormal(positions, t);
    const a: number = 3 * indices[3 * t]!;
    return (
      (positions[3 * v]! - positions[a]!) * normal[0]! +
      (positions[3 * v + 1]! - positions[a + 1]!) * normal[1]! +
      (positions[3 * v + 2]! - positions[a + 2]!) * normal[2]!
    );
  }

  /** Distance to triangle `o` of `t`'s deepest corner behind its plane. */
  function sunk(positions: ArrayLike<number>, t: number, o: number): number {
    let deepest: number = 0;
    for (let corner: number = 0; corner < 3; ++corner) {
      const v: number = indices[3 * t + corner]!;
      if (!(behind(positions, v, o) < 0)) continue;
      deepest = Math.max(
        deepest,
        Math.sqrt(
          closestHumanTrianglePoint(
            positions,
            indices[3 * o]!,
            indices[3 * o + 1]!,
            indices[3 * o + 2]!,
            positions[3 * v]!,
            positions[3 * v + 1]!,
            positions[3 * v + 2]!,
            closest,
          ),
        ),
      );
    }
    return deepest;
  }

  /** Deepest crossing, each read by the shallower of its two triangles. */
  function cornerDepth(
    positions: ArrayLike<number>,
    crossings: readonly number[],
  ): number {
    let depth: number = 0;
    for (let at: number = 0; at < crossings.length; at += 2) {
      const t: number = crossings[at]!;
      const o: number = crossings[at + 1]!;
      depth = Math.max(
        depth,
        Math.min(sunk(positions, t, o), sunk(positions, o, t)),
      );
    }
    return depth;
  }

  /** Depth of region `inner`'s pocket behind region `outer`. */
  function pocketDepth(
    positions: ArrayLike<number>,
    regions: Map<number, IAutoMovieMeshQueryHierarchy<IHumanContactBucket>>,
    inner: number,
    outer: number,
    seeds: readonly number[],
    zone: Float64Array,
  ): number {
    if (seeds.length === 0) return 0;
    let hierarchy: IAutoMovieMeshQueryHierarchy<IHumanContactBucket> | undefined =
      regions.get(outer);
    if (hierarchy === undefined) {
      hierarchy = buildHumanContactBuckets(positions, indices, regionTriangles[outer]!);
      regions.set(outer, hierarchy);
    }
    const root: IAutoMovieMeshQueryHierarchy<IHumanContactBucket> = hierarchy;
    const point: number[] = [0, 0, 0];
    let best2: number;
    let bestTriangle: number;
    let mask: number;
    let bx: number;
    let by: number;
    let bz: number;

    // three-mesh-bvh closestPointToPoint visits the closer box first and
    // rechecks the other against the improved bound. Keep equal boxes
    // eligible here so the source triangle breaks ties across buckets.
    // https://github.com/gkjohnson/three-mesh-bvh/blob/6b3a1aaff80b1a84c2f06f7a2ec3cae0160b1425/src/core/cast/closestPointToPoint.js#L21-L47
    function visit(node: IAutoMovieMeshQueryHierarchy<IHumanContactBucket>): void {
      if (node.type === "branch") {
        const left: number = AutoMovieEngineGeometry.boundMeshQueryPoint(
          node.left, point, best2,
        );
        const right: number = AutoMovieEngineGeometry.boundMeshQueryPoint(
          node.right, point, best2,
        );
        if (left <= right) {
          if (left <= best2) visit(node.left);
          if (right <= best2) visit(node.right);
        } else {
          if (right <= best2) visit(node.right);
          if (left <= best2) visit(node.left);
        }
        return;
      }
      for (const bucket of node.triangles) {
        if (AutoMovieEngineGeometry.boundMeshQueryPoint(bucket, point, best2) > best2)
          continue;
        for (const t of bucket.faces) {
          const distance2: number = closestHumanTrianglePoint(
            positions,
            indices[3 * t]!,
            indices[3 * t + 1]!,
            indices[3 * t + 2]!,
            point[0]!,
            point[1]!,
            point[2]!,
            closest,
          );
          if (distance2 < best2 || (distance2 === best2 && t < bestTriangle)) {
            best2 = distance2;
            bestTriangle = t;
            mask =
              (closest[3] === 0 ? 1 : 0) |
              (closest[4] === 0 ? 2 : 0) |
              (closest[5] === 0 ? 4 : 0);
            bx = closest[0]!;
            by = closest[1]!;
            bz = closest[2]!;
          }
        }
      }
    }

    /** Closest distance from `v` to the other region, its sign by the face. */
    function reach(v: number): number {
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      const pz: number = positions[3 * v + 2]!;
      point[0] = px;
      point[1] = py;
      point[2] = pz;
      best2 = Infinity;
      bestTriangle = -1;
      visit(root);
      if (bestTriangle === -1 || onRim(bestTriangle, mask)) return Infinity;
      triangleNormal(positions, bestTriangle);
      const side: number =
        (px - bx) * normal[0]! + (py - by) * normal[1]! + (pz - bz) * normal[2]!;
      return side < 0 ? -Math.sqrt(best2) : Math.sqrt(best2);
    }

    ++stamp;
    let depth: number = 0;
    const pending: number[] = [];
    for (const seed of seeds) {
      const r: number = representatives[seed]!;
      if (seen[r] === stamp) continue;
      seen[r] = stamp;
      pending.push(r);
    }
    while (pending.length > 0) {
      const v: number = pending.pop()!;
      const signed: number = reach(v);
      if (!(signed < 0)) continue;
      depth = Math.max(depth, -signed);
      for (let at: number = offsets[v]!; at < offsets[v + 1]!; ++at)
        for (let step: number = 1; step <= 2; ++step) {
          const next: number = neighbour(corners[at]!, step);
          if (seen[next] === stamp || vertexRegions[next] !== inner) continue;
          seen[next] = stamp;
          const x: number = positions[3 * next]!;
          const y: number = positions[3 * next + 1]!;
          const z: number = positions[3 * next + 2]!;
          if (
            x < zone[0]! ||
            y < zone[1]! ||
            z < zone[2]! ||
            x > zone[3]! ||
            y > zone[4]! ||
            z > zone[5]!
          )
            continue;
          pending.push(next);
        }
    }
    return depth;
  }

  return (positions: ArrayLike<number>) => {
    const regions: Map<number, IAutoMovieMeshQueryHierarchy<IHumanContactBucket>> = new Map();
    return (
      low: number,
      high: number,
      crossings: readonly number[],
    ): number => {
      if (crossings.length === 0) return 0;
      if (low === high) return cornerDepth(positions, crossings);
      const zone: Float64Array = new Float64Array([
        Infinity,
        Infinity,
        Infinity,
        -Infinity,
        -Infinity,
        -Infinity,
      ]);
      const lowSeeds: number[] = [];
      const highSeeds: number[] = [];
      for (let at: number = 0; at < crossings.length; at += 2) {
        const t: number = crossings[at]!;
        const o: number = crossings[at + 1]!;
        for (const triangle of [t, o])
          for (let corner: number = 0; corner < 3; ++corner) {
            const v: number = 3 * indices[3 * triangle + corner]!;
            for (let axis: number = 0; axis < 3; ++axis) {
              zone[axis] = Math.min(zone[axis]!, positions[v + axis]!);
              zone[3 + axis] = Math.max(zone[3 + axis]!, positions[v + axis]!);
            }
          }
        for (let corner: number = 0; corner < 3; ++corner) {
          const tv: number = indices[3 * t + corner]!;
          if (behind(positions, tv, o) < 0) lowSeeds.push(tv);
          const ov: number = indices[3 * o + corner]!;
          if (behind(positions, ov, t) < 0) highSeeds.push(ov);
        }
      }
      for (let axis: number = 0; axis < 3; ++axis) {
        zone[axis] = zone[axis]! - reachLimit;
        zone[3 + axis] = zone[3 + axis]! + reachLimit;
      }
      return Math.max(
        pocketDepth(positions, regions, low, high, lowSeeds, zone),
        pocketDepth(positions, regions, high, low, highSeeds, zone),
      );
    };
  };
}
