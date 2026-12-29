import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { dot, subtract } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";

/** Intersect an open sight segment with the remaining material of a region's walls. */
export function prepareSightWalls(
  region: IEnvironmentRegionRecord,
): (from: IAutoMovieVector3, to: IAutoMovieVector3) => string | null {
  const walls = region.faces.flatMap(({ id, kind, outline, normal, holes, openings }) => {
    if (kind !== "wall" || outline.length < 3) return [];
    const x = Math.abs(normal.x), y = Math.abs(normal.y), z = Math.abs(normal.z);
    const project = (p: IAutoMovieVector3): IAutoMovieVector2 =>
      x >= y && x >= z ? { x: p.z, y: p.y } : y >= z ? { x: p.x, y: p.z } : { x: p.x, y: p.y };
    const plan = {
      outer: outline.map(project),
      holes: [...holes, ...openings.map((opening) => opening.outline)].map((ring) => ring.map(project)),
    };
    return [{ id, normal, origin: outline[0]!, project, plan }];
  });
  return (from, to) => {
    let first: number = 1;
    let blocker: string | null = null;
    const delta = subtract(to, from);
    for (const { id, normal, origin, project, plan } of walls) {
      const speed = dot(delta, normal);
      if (speed === 0) continue;
      const t = dot(subtract(origin, from), normal) / speed;
      if (t <= 0 || t >= first) continue;
      if (inPlanarRegion(project({
        x: from.x + delta.x * t, y: from.y + delta.y * t, z: from.z + delta.z * t,
      }), plan)) {
        first = t;
        blocker = id;
      }
    }
    return blocker;
  };
}
