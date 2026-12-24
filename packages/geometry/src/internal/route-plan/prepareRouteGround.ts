import type { IAutoMovieEnvironmentCollisionShape, IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import type { IRouteFoot } from "./IRouteFoot";
import type { IRouteGround } from "./IRouteGround";

/** Prepare the grounds of a scene for the contacts of a body. */
export function prepareRouteGround(scene: readonly IAutoMovieEnvironmentCollisionShape[]): IRouteGround {
  const grounds = scene.flatMap(({ geometry }) => {
    if (geometry.kind !== "ground") return [];
    const { boundary, holes, rule, onward } = geometry;
    const length: number = onward === undefined ? 0 : Math.hypot(onward.x, onward.z);
    const rings: readonly (readonly IAutoMovieEnvironmentPlanPoint[])[] = [boundary, ...holes];
    return [{
      rings,
      onward: onward === undefined || length === 0 ? null : { x: onward.x / length, z: onward.z / length },
      sample: prepareGroundRule(rule).sample,
      inside: prepareSurfaceContainsPoint(boundary),
      // The rim of a hole still bears.
      voids: holes.map((hole) => prepareSurfaceContainsPoint(hole, false)),
    }];
  });

  function read(ground: number, x: number, z: number): IRouteFoot {
    const { height, normal } = grounds[ground]!.sample(x, z);
    // A rise too steep for binary64 has no normal.
    return normal === null
      ? { x, z, height, slopeX: Infinity, slopeZ: Infinity, ground }
      : { x, z, height, slopeX: -normal.x / normal.y, slopeZ: -normal.z / normal.y, ground };
  }

  return {
    onward: (ground) => grounds[ground]!.onward,
    foot(x, z, near, reach) {
      const point = { x, y: 0, z };
      let best: IRouteFoot | null = null;
      let least: number = Infinity;
      for (const [index, { inside, voids }] of grounds.entries()) {
        if (!inside(point) || voids.some((hole) => hole(point))) continue;
        const foot: IRouteFoot = read(index, x, z);
        // All grounds within reach are equally near.
        const off: number = Math.max(reach, Math.abs(foot.height - near));
        if (best !== null && (off > least || off === least && foot.height <= best.height)) continue;
        best = foot;
        least = off;
      }
      return best;
    },
    gap(x, z, dx, dz, near, reach) {
      let ahead: number = Infinity, behind: number = Infinity, high: number = 0, low: number = 0;
      for (const [index, { rings }] of grounds.entries())
        for (const ring of rings)
          for (const [i, a] of ring.entries()) {
            const b: IAutoMovieEnvironmentPlanPoint = ring[(i + 1) % ring.length]!;
            const ex: number = b.x - a.x, ez: number = b.z - a.z;
            const cross: number = dx * ez - dz * ex;
            if (cross === 0) continue;
            const share: number = ((a.x - x) * dz - (a.z - z) * dx) / cross;
            if (share < 0 || share > 1) continue;
            const along: number = ((a.x - x) * ez - (a.z - z) * ex) / cross;
            if (along >= 0 ? along >= ahead : -along >= behind) continue;
            const { height } = read(index, x + along * dx, z + along * dz);
            if (Math.abs(height - near) > reach) continue;
            if (along >= 0) {
              ahead = along;
              high = height;
            } else {
              behind = -along;
              low = height;
            }
          }
      const width: number = ahead + behind;
      if (width === Infinity) return null;
      const slope: number = width > 0 ? (high - low) / width : 0;
      return {
        width, rise: Math.abs(high - low),
        foot: { x, z, height: low + slope * behind, slopeX: slope * dx, slopeZ: slope * dz, ground: -1 },
      };
    },
  };
}
