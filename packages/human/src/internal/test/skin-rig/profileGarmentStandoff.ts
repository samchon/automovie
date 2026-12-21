import { AutoMovieGeometryMeshQueryHierarchyOperations as Hierarchy } from "@automovie/geometry";
import type { IAutoMovieGarmentStretchSet, IAutoMovieGarmentWearer } from "@automovie/interface";
import { Ray, Triangle, Vector3 } from "three";

import { garmentRegionPlanes } from "../../model/garmentRegionPlanes";

/**
 * Diagnose a failed area certificate with independent outward rays at
 * required face centroids. Samples distinguish a missed panel from a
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
  // A cloth point on the required ray must clear its own triangle up to
  // clearance. If another skin triangle excludes both ends of the remaining
  // interval, convexity of its offset excludes the entire interval.
  const skinTree = Hierarchy.buildMeshQueryHierarchy(
    Array.from({ length: wearer.indices.length / 3 }, (_, ordinal) => {
      const triangle = face(wearer.positions, wearer.indices, 3 * ordinal);
      const low = triangle.a.clone().min(triangle.b).min(triangle.c).toArray();
      const high = triangle.a.clone().max(triangle.b).max(triangle.c).toArray();
      return { ordinal, triangle, low, high, centre: triangle.getMidpoint(new Vector3()).toArray() };
    }),
  );
  const start = new Vector3();
  const end = new Vector3();
  function obstruction(): number | null {
    ray.at(Math.max(minimum, clearance), start);
    ray.at(maximum, end);
    const centre = end.toArray();
    const candidates = Hierarchy.collectSpatialQueryCandidates(skinTree, {
      ordinal: -1, centre, low: centre.map((x) => x - clearance), high: centre.map((x) => x + clearance),
    }, clearance, "overlap");
    for (const { ordinal, triangle } of candidates)
      if (triangle.closestPointToPoint(end, hit).distanceTo(end) < clearance &&
          triangle.closestPointToPoint(start, hit).distanceTo(start) < clearance) return ordinal;
    return null;
  }
  return coverage.regions.map((region) => {
    const panels: Triangle[] = [];
    for (const layer of layers)
      if (region.by.includes(layer.name))
        for (let i = 0; i < layer.indices.length; i += 3)
          panels.push(face(layer.positions, layer.indices, i));
    let blocked = 0;
    let witness: number[] | undefined;
    let missed = 0;
    let low = Infinity;
    let high = -Infinity;
    let near = 0;
    let within = 0;
    const far: number[] = [];
    const { positions, indices, accepts } = wearer;
    for (let i = 0; i < indices.length; i += 3) {
      if (accepts && ![0, 1, 2].some((j) => accepts(indices[i + j]!))) continue;
      const skin = face(positions, indices, i);
      const xyz = [...skin.a.toArray(), ...skin.b.toArray(), ...skin.c.toArray()];
      if (!region.parts.some((part) => garmentRegionPlanes(wearer.joints, xyz, part)
        ?.every(([a, b, c]) => a + b + c >= 0n))) continue;
      skin.getNormal(ray.direction);
      skin.getMidpoint(ray.origin);
      let nearest = Infinity;
      for (const { a, b, c } of panels)
        if (ray.intersectTriangle(a, b, c, false, hit))
          nearest = Math.min(nearest, hit.distanceTo(ray.origin));
      if (nearest > maximum) {
        const other = obstruction();
        if (other !== null) {
          ++blocked;
          witness ??= [i / 3, other];
        }
      }
      if (nearest === Infinity) {
        ++missed;
        low = Math.min(low, ray.origin.y);
        high = Math.max(high, ray.origin.y);
      }
      else if (nearest < minimum) ++near;
      else if (nearest > maximum) far.push(nearest);
      else ++within;
    }
    far.sort((a, b) => a - b);
    return JSON.stringify({ name: region.name, blocked, witness, missed, low, high, near, within, far: far.length,
      medianFar: far[Math.floor(far.length / 2)], maximumFar: far.at(-1) });
  }).join(" ");
}
