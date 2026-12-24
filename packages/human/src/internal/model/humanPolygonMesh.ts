import {
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Join consecutive measured rings along the side faces of their convex hull,
 * including the pitched jaw. Exchanging forward and left reverses winding.
 * Preserve the original point indices across both sides of every ring.
 */
export function humanPolygonMesh(
  module: IAutoMovieResolveHumanoidRingModules.IModule,
): IAutoMovieMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const starts: number[] = [];
  function append(p: IAutoMovieVector3): number {
    // Detects arithmetic overflow in ring vertex norm.
    if (Math.hypot(p.x, p.y, p.z) === Infinity)
      throw new Error("Nonfinite ring point.");
    positions.push(p.z, p.y, p.x);
    return positions.length / 3 - 1;
  }
  if (module.rings.length < 2) throw new Error("Missing polygon band.");
  for (const ring of module.rings) {
    if (!(ring.depth > 0 && ring.breadth > 0 && ring.points.length >= 3))
      throw new Error("Collapsed polygon section.");
    starts.push(positions.length / 3);
    for (const p of ring.points) append(p);
  }
  for (let i: number = 1; i < module.rings.length; ++i) {
    const lower: IAutoMovieVector3[] = module.rings[i - 1]!.points;
    const points: IAutoMovieVector3[] = [...lower, ...module.rings[i]!.points];
    const hull: IAutoMoviePhysicalHullFaces.IHull = AutoMovieGeometryPhysicalHullFaces.build(
      points,
    );
    const first: number = starts[i - 1]!;
    const covered: Set<number> = new Set();
    for (const face of hull.faces) {
      const loop: number[] = face.loop.map((p: IAutoMovieVector3): number =>
        points.findIndex((q: IAutoMovieVector3): boolean =>
          AutoMovieGeometryVector3.distance(p, q) <= hull.tolerance));
      if (loop.includes(-1)) throw new Error("Unknown ring vertex.");
      if (loop.every((k: number): boolean => k < lower.length) ||
          loop.every((k: number): boolean => k >= lower.length)) continue;
      for (const k of loop) covered.add(k);
      for (let j: number = 2; j < loop.length; ++j)
        indices.push(first + loop[0]!, first + loop[j]!, first + loop[j - 1]!);
    }
    if (covered.size !== points.length)
      throw new Error("Incomplete polygon band.");
  }
  for (const i of [0, module.rings.length - 1]) {
    const ring: IAutoMovieResolveHumanoidRingModules.IRing = module.rings[i]!;
    const apex: number = append(
      (i === 0 ? module.basePole : module.pole) ?? ring.centre,
    );
    for (let j: number = 0; j < ring.points.length; ++j) {
      const a: number = starts[i]! + j;
      const b: number = starts[i]! + (j + 1) % ring.points.length;
      if (i === 0) indices.push(apex, a, b);
      else indices.push(apex, b, a);
    }
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}
