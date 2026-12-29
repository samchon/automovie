import type { IAutoMovieWorldBounds } from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform";
import type { IHostMatter } from "./IHostMatter";
import { collisionIndex } from "./collisionIndex";

/**
 * Prepare a spatial index (`collisionIndex`) and O(1) id lookup map over host
 * matter pieces once so multiple opening cuts avoid rebuilding the BVH (#8828).
 */
export function prepareHostMatterIndex(hosts: readonly IHostMatter[]): {
  readonly byId: ReadonlyMap<string, IHostMatter>;
  readonly nearby: (bounds: IAutoMovieWorldBounds) => readonly IHostMatter[];
} {
  const byId = new Map<string, IHostMatter>();
  const bounded: (IHostMatter & { readonly bounds: IAutoMovieWorldBounds })[] = [];
  for (const h of hosts) {
    byId.set(h.id, h);
    bounded.push({
      ...h,
      bounds: h.bounds ?? computeHostBounds(h),
    });
  }
  const query = bounded.length > 0 ? collisionIndex(bounded) : null;
  return {
    byId,
    nearby: (bounds) => (query ? query(bounds) : []),
  };
}

function computeHostBounds(host: IHostMatter): IAutoMovieWorldBounds {
  if (host.outline && host.outline.length >= 3) {
    const toWorld = preparePoint(host.frame);
    const halfZ: number = Math.max(host.thickness * 0.5, 0.05);
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (const p of host.outline) {
      for (const z of [-halfZ, halfZ]) {
        const w = toWorld({ x: p.x, y: p.y, z });
        if (w.x < minX) minX = w.x;
        if (w.y < minY) minY = w.y;
        if (w.z < minZ) minZ = w.z;
        if (w.x > maxX) maxX = w.x;
        if (w.y > maxY) maxY = w.y;
        if (w.z > maxZ) maxZ = w.z;
      }
    }
    return {
      min: { x: minX, y: minY, z: minZ },
      max: { x: maxX, y: maxY, z: maxZ },
    };
  }
  const r: number = Math.max(host.radius ?? 2, host.thickness);
  return {
    min: {
      x: host.frame.position.x - r,
      y: host.frame.position.y - r,
      z: host.frame.position.z - r,
    },
    max: {
      x: host.frame.position.x + r,
      y: host.frame.position.y + r,
      z: host.frame.position.z + r,
    },
  };
}
