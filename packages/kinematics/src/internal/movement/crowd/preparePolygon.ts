import type { IDiscs } from "./IDiscs";
import type { IEdge } from "./IEdge";
import type { IHit } from "./IHit";
import { earlier } from "./earlier";

/**
 * A reader of the first contact of a disc of radius `r` moving at `u` with a
 * still convex polygon, or null: the earliest of its edges offset by `r` and
 * its corners' rounded caps, the disc's own `discs` about each.
 */
export function preparePolygon(
  edges: readonly IEdge[],
): (
  px: number,
  pz: number,
  ux: number,
  uz: number,
  r: number,
  discs: IDiscs,
) => IHit | null {
  return (
    px: number,
    pz: number,
    ux: number,
    uz: number,
    r: number,
    discs: IDiscs,
  ): IHit | null => {
    let best: IHit | null = null;
    for (const { x, z, dx, dz, length, nx, nz } of edges) {
      const d: number = (px - x) * nx + (pz - z) * nz;
      const rate: number = ux * nx + uz * nz;
      if (d > r && rate < 0) {
        const time: number = (d - r) / -rate;
        const hx: number = px + ux * time;
        const hz: number = pz + uz * time;
        const along: number = ((hx - x) * dx + (hz - z) * dz) / length;
        if (along >= 0 && along <= length)
          best =
            earlier(best, { time, nx, nz, ux, uz });
      }

      // The corner's rounded cap: a disc of radius r about it.
      best =
        earlier(best, discs(px, pz, ux, uz, x, z, 0, 0));
    }
    return best;
  };
}
