import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

import { closestHumanTrianglePoint } from "./closestHumanTrianglePoint";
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
 * Own: the pocket stays within `REACH` of the crossing triangles' bounds, so
 * a depth beyond it reads as at least `REACH`.
 */
export function prepareHumanSelfContactDepth(
  input: IHumanSelfContactTopology,
): (
  positions: ArrayLike<number>,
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
  const triangleNormal = (positions: ArrayLike<number>, t: number): void => {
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
  };

  /** Signed distance of vertex `v` from triangle `t`'s plane. */
  const behind = (positions: ArrayLike<number>, v: number, t: number): number => {
    triangleNormal(positions, t);
    const a: number = 3 * indices[3 * t]!;
    return (
      (positions[3 * v]! - positions[a]!) * normal[0]! +
      (positions[3 * v + 1]! - positions[a + 1]!) * normal[1]! +
      (positions[3 * v + 2]! - positions[a + 2]!) * normal[2]!
    );
  };

  /** Distance to triangle `o` of `t`'s deepest corner behind its plane. */
  const sunk = (positions: ArrayLike<number>, t: number, o: number): number => {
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
  };

  /** Deepest crossing, each read by the shallower of its two triangles. */
  const cornerDepth = (
    positions: ArrayLike<number>,
    crossings: readonly number[],
  ): number => {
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
  };

  /** Depth of region `inner`'s pocket behind region `outer`. */
  const pocketDepth = (
    positions: ArrayLike<number>,
    inner: number,
    outer: number,
    seeds: readonly number[],
    zone: Float64Array,
  ): number => {
    // The other region's triangles near the crossings, binned on a grid.
    const nearby: number[] = [];
    for (const t of regionTriangles[outer]!) {
      let inside: boolean = true;
      for (let axis: number = 0; axis < 3 && inside; ++axis) {
        let lowest: number = Infinity;
        let highest: number = -Infinity;
        for (let corner: number = 0; corner < 3; ++corner) {
          const value: number = positions[3 * indices[3 * t + corner]! + axis]!;
          lowest = Math.min(lowest, value);
          highest = Math.max(highest, value);
        }
        inside = highest >= zone[axis]! && lowest <= zone[3 + axis]!;
      }
      if (inside) nearby.push(t);
    }
    if (nearby.length === 0) return 0;
    const counts: number[] = [0, 1, 2].map((axis: number): number =>
      Math.max(1, Math.ceil((zone[3 + axis]! - zone[axis]!) / CELL)),
    );
    const cellOf = (value: number, axis: number): number =>
      Math.min(
        counts[axis]! - 1,
        Math.max(0, Math.floor((value - zone[axis]!) / CELL)),
      );
    const cells: Map<number, number[]> = new Map();
    for (const t of nearby) {
      const from: number[] = [];
      const to: number[] = [];
      for (let axis: number = 0; axis < 3; ++axis) {
        let lowest: number = Infinity;
        let highest: number = -Infinity;
        for (let corner: number = 0; corner < 3; ++corner) {
          const value: number = positions[3 * indices[3 * t + corner]! + axis]!;
          lowest = Math.min(lowest, value);
          highest = Math.max(highest, value);
        }
        from.push(cellOf(lowest, axis));
        to.push(cellOf(highest, axis));
      }
      for (let x: number = from[0]!; x <= to[0]!; ++x)
        for (let y: number = from[1]!; y <= to[1]!; ++y)
          for (let z: number = from[2]!; z <= to[2]!; ++z) {
            const key: number = x + counts[0]! * (y + counts[1]! * z);
            const list: number[] | undefined = cells.get(key);
            if (list === undefined) cells.set(key, [t]);
            else list.push(t);
          }
    }
    const visits: Map<number, number> = new Map();
    let query: number = 0;
    const span: number = Math.max(...counts);

    /** Closest distance from `v` to the other region, its sign by the face. */
    const reach = (v: number): number => {
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      const pz: number = positions[3 * v + 2]!;
      const cx: number = cellOf(px, 0);
      const cy: number = cellOf(py, 1);
      const cz: number = cellOf(pz, 2);
      ++query;
      let best2: number = Infinity;
      let bestTriangle: number = -1;
      let mask: number = 0;
      let bx: number = 0;
      let by: number = 0;
      let bz: number = 0;
      for (let ring: number = 0; ring <= span; ++ring) {
        for (let x: number = cx - ring; x <= cx + ring; ++x)
          for (let y: number = cy - ring; y <= cy + ring; ++y)
            for (let z: number = cz - ring; z <= cz + ring; ++z) {
              if (
                Math.max(
                  Math.abs(x - cx),
                  Math.abs(y - cy),
                  Math.abs(z - cz),
                ) !== ring ||
                x < 0 ||
                y < 0 ||
                z < 0 ||
                x >= counts[0]! ||
                y >= counts[1]! ||
                z >= counts[2]!
              )
                continue;
              const list: number[] | undefined = cells.get(
                x + counts[0]! * (y + counts[1]! * z),
              );
              if (list === undefined) continue;
              for (const t of list) {
                if (visits.get(t) === query) continue;
                visits.set(t, query);
                const distance2: number = closestHumanTrianglePoint(
                  positions,
                  indices[3 * t]!,
                  indices[3 * t + 1]!,
                  indices[3 * t + 2]!,
                  px,
                  py,
                  pz,
                  closest,
                );
                if (distance2 < best2) {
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
        // A cell beyond this ring lies at least `ring` cells away.
        if (best2 <= (ring * CELL) ** 2) break;
      }
      if (bestTriangle === -1 || onRim(bestTriangle, mask)) return Infinity;
      triangleNormal(positions, bestTriangle);
      const side: number =
        (px - bx) * normal[0]! + (py - by) * normal[1]! + (pz - bz) * normal[2]!;
      return side < 0 ? -Math.sqrt(best2) : Math.sqrt(best2);
    };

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
  };

  return (
    positions: ArrayLike<number>,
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
      zone[axis] = zone[axis]! - REACH;
      zone[3 + axis] = zone[3 + axis]! + REACH;
    }
    return Math.max(
      pocketDepth(positions, low, high, lowSeeds, zone),
      pocketDepth(positions, high, low, highSeeds, zone),
    );
  };
}

/**
 * Own: four times the skin's give, so a press past the give stays measured
 * well beyond it.
 */
const REACH: number = 4 * AutoMovieEngineFilmTolerance.SELF;

/** Own: half the skin's give, a few skin triangles across. */
const CELL: number = AutoMovieEngineFilmTolerance.SELF / 2;
