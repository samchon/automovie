import { AutoMovieGeometryMeshQueryHierarchyOperations as Hierarchy } from "@automovie/geometry";
import type { IAutoMovieGarmentStretchSet, IAutoMovieGarmentWearer } from "@automovie/interface";
import { Ray, Triangle, Vector3 } from "three";

import { GarmentCoverageMask } from "../../model/GarmentCoverageMask";
import { garmentRegionPlanes } from "../../model/garmentRegionPlanes";

/**
 * Diagnose a failed area certificate with independent outward rays at
 * interior points of clipped required patches. Samples distinguish a missed panel from a
 * distant one. They never determine whether an outfit may be displayed.
 */
export function profileGarmentStandoff(
  wearer: IAutoMovieGarmentWearer,
  layers: readonly { name: string; positions: ArrayLike<number>; indices: ArrayLike<number> }[],
  coverage: IAutoMovieGarmentStretchSet.ICoverage,
  clearance: number,
): string {
  const { minimum, maximum } = coverage.standoff;
  const ray = new Ray();
  const hit = new Vector3();
  function face(positions: ArrayLike<number>, indices: ArrayLike<number>, index: number): Triangle {
    return new Triangle(...[0, 1, 2].map((j) =>
      new Vector3().fromArray(positions, 3 * indices[index + j]!)));
  }
  return coverage.regions.map((region) => {
    const panels: Triangle[] = [];
    let clothMinY = Infinity;
    let clothMaxY = -Infinity;
    for (const layer of layers)
      if (region.by.includes(layer.name))
        for (let i = 0; i < layer.indices.length; i += 3) {
          const tri = face(layer.positions, layer.indices, i);
          panels.push(tri);
          clothMinY = Math.min(clothMinY, tri.a.y, tri.b.y, tri.c.y);
          clothMaxY = Math.max(clothMaxY, tri.a.y, tri.b.y, tri.c.y);
        }
    const probes: {
      ordinal: number; start: Vector3; end: Vector3;
      low: number[]; high: number[]; centre: number[]; obstacle: number | null;
    }[] = [];
    let blocked = 0;
    let witness: number[] | undefined;
    let missed = 0;
    let low = Infinity;
    let high = -Infinity;
    let near = 0;
    let within = 0;
    const far: number[] = [];
    let farFront = 0;
    let farBack = 0;
    let farMid = 0;
    let farEuclidWithin = 0;
    let maxEuclid = 0;
    let worstFar: { d: number; euclid: number; p: number[]; n: number[] } | undefined;
    let missedSample: { euclid: number; p: number[]; n: number[] } | undefined;
    const round = (v: Vector3) => [v.x, v.y, v.z].map((x) => Math.round(x * 1e4) / 1e4);
    const euclidDist = (p: Vector3): number => {
      let best = Infinity;
      for (const tri of panels) {
        const d = tri.closestPointToPoint(p, hit).distanceTo(p);
        if (d < best) best = d;
      }
      return best;
    };
    const { positions, indices, accepts } = wearer;
    for (let i = 0; i < indices.length; i += 3) {
      if (accepts && ![0, 1, 2].some((j) => accepts(indices[i + j]!))) continue;
      const skin = face(positions, indices, i);
      const xyz = [...skin.a.toArray(), ...skin.b.toArray(), ...skin.c.toArray()];
      const remaining = new GarmentCoverageMask();
      skin.getNormal(ray.direction);
      for (const part of region.parts) {
        const planes = garmentRegionPlanes(wearer.joints, xyz, part);
        if (!planes) continue;
        for (const [a, b, c] of remaining.take(planes).interiors()) {
          ray.origin.copy(skin.a).multiplyScalar(a).addScaledVector(skin.b, b).addScaledVector(skin.c, c);
          sample(i / 3);
        }
      }
    }
    function sample(ordinal: number): void {
      let nearest = Infinity;
      for (const { a, b, c } of panels)
        if (ray.intersectTriangle(a, b, c, false, hit))
          nearest = Math.min(nearest, hit.distanceTo(ray.origin));
      if (nearest > maximum) {
        const end = ray.at(maximum, new Vector3());
        const centre = end.toArray();
        probes.push({
          ordinal, end, start: ray.at(Math.max(minimum, clearance), new Vector3()),
          centre, low: centre.map((x) => x - clearance), high: centre.map((x) => x + clearance),
          obstacle: null,
        });
      }
      if (nearest === Infinity) {
        ++missed;
        low = Math.min(low, ray.origin.y);
        high = Math.max(high, ray.origin.y);
        missedSample ??= { euclid: euclidDist(ray.origin), p: round(ray.origin), n: round(ray.direction) };
      }
      else if (nearest < minimum) ++near;
      else if (nearest > maximum) {
        far.push(nearest);
        if (ray.origin.x >= 0) ++farFront; else ++farBack;
        if (Math.abs(ray.origin.z) < 0.04) ++farMid;
        const euclid = euclidDist(ray.origin);
        if (euclid <= maximum) ++farEuclidWithin;
        if (euclid > maxEuclid) maxEuclid = euclid;
        if (!worstFar || nearest > worstFar.d)
          worstFar = { d: nearest, euclid, p: round(ray.origin), n: round(ray.direction) };
      }
      else ++within;
    }
    // Index failed rays only. Stream all skin faces, including those
    // outside the region: a neighbouring body part can obstruct a ray.
    if (probes.length && clearance > 0) {
      const tree = Hierarchy.buildMeshQueryHierarchy(probes.slice());
      const triangle = new Triangle();
      const low = new Vector3();
      const high = new Vector3();
      for (let i = 0; i < indices.length && blocked < probes.length; i += 3) {
        triangle.a.fromArray(positions, 3 * indices[i]!);
        triangle.b.fromArray(positions, 3 * indices[i + 1]!);
        triangle.c.fromArray(positions, 3 * indices[i + 2]!);
        low.copy(triangle.a).min(triangle.b).min(triangle.c);
        high.copy(triangle.a).max(triangle.b).max(triangle.c);
        if (low.x > tree.high[0]! || low.y > tree.high[1]! || low.z > tree.high[2]! ||
            high.x < tree.low[0]! || high.y < tree.low[1]! || high.z < tree.low[2]!) continue;
        const candidates = Hierarchy.collectSpatialQueryCandidates(tree, {
          ordinal: i / 3, low: low.toArray(), high: high.toArray(),
          centre: triangle.getMidpoint(hit).toArray(),
        }, clearance, "overlap");
        for (const probe of candidates) {
          if (probe.obstacle !== null || probe.ordinal === i / 3) continue;
          // A triangle's clearance offset is convex. Excluding both ends
          // excludes the entire interval along the outward normal.
          if (triangle.closestPointToPoint(probe.end, hit).distanceTo(probe.end) < clearance &&
              triangle.closestPointToPoint(probe.start, hit).distanceTo(probe.start) < clearance) {
            probe.obstacle = i / 3;
            ++blocked;
          }
        }
      }
      const first = probes.find((probe) => probe.obstacle !== null);
      if (first) witness = [first.ordinal, first.obstacle!];
    }
    far.sort((a, b) => a - b);
    return JSON.stringify({ name: region.name, blocked, witness, missed, low, high, near, within, far: far.length,
      medianFar: far[Math.floor(far.length / 2)], maximumFar: far.at(-1),
      clothY: [Math.round(clothMinY * 1e4) / 1e4, Math.round(clothMaxY * 1e4) / 1e4],
      farFront, farBack, farMid, farEuclidWithin, maxEuclid: Math.round(maxEuclid * 1e4) / 1e4,
      worstFar, missedSample });
  }).join(" ");
}
