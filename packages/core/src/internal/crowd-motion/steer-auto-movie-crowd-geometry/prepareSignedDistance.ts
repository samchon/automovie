import type { IEdge as ISteerAutoMovieCrowdGeometryEdge } from "./IEdge";
import type { IFloorDirection as ISteerAutoMovieCrowdGeometryFloorDirection } from "./IFloorDirection";
import type { SignedDistance as SteerAutoMovieCrowdGeometrySignedDistance } from "./SignedDistance";

/**
 * A reader of the signed distance to a convex polygon, negative inside.
 * An optional output receives the outward unit normal at the nearest
 * feature. The first edge wins ties and an empty ring writes zero.
 */
export function prepareSignedDistance(
  edges: readonly ISteerAutoMovieCrowdGeometryEdge[],
): SteerAutoMovieCrowdGeometrySignedDistance {
  return (
    px: number,
    pz: number,
    normal?: ISteerAutoMovieCrowdGeometryFloorDirection,
  ): number => {
    let outside: number = -Infinity;
    let nearest: number = Infinity;
    let faceX: number = 0;
    let faceZ: number = 0;
    let offsetX: number = 0;
    let offsetZ: number = 0;
    for (const { x, z, dx, dz, length, nx, nz } of edges) {
      const plane: number = (px - x) * nx + (pz - z) * nz;
      if (normal !== undefined && plane > outside) {
        faceX = nx;
        faceZ = nz;
      }
      outside = Math.max(outside, plane);
      const u: number = Math.max(
        0,
        Math.min(length, ((px - x) * dx + (pz - z) * dz) / length),
      );
      const sx: number = x + (dx * u) / length - px;
      const sz: number = z + (dz * u) / length - pz;
      const distance: number = Math.hypot(sx, sz);
      if (normal !== undefined && distance < nearest) {
        offsetX = sx;
        offsetZ = sz;
      }
      nearest = Math.min(nearest, distance);
    }
    if (normal !== undefined) {
      const exterior: boolean = outside > 0 && nearest > 0;
      normal.x = exterior ? -offsetX / nearest : faceX;
      normal.z = exterior ? -offsetZ / nearest : faceZ;
    }
    return outside <= 0 ? outside : nearest;
  };
}
