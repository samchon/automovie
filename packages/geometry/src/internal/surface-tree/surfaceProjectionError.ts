import { loftProjectionError } from "../loft-solid/loftProjectionError";

/** Bound the squared residual error using edges and query relative to the first corner. */
export function surfaceProjectionError(
  px: number, py: number, pz: number,
  ux: number, uy: number, uz: number,
  vx: number, vy: number, vz: number,
  weights: Float64Array,
): number {
  const uu: number = ux * ux + uy * uy + uz * uz;
  const vv: number = vx * vx + vy * vy + vz * vz;
  // Bound the improvement any point on this face can make over the
  // computed projection. This also covers ill-conditioned triangles.
  return loftProjectionError(
    px * px + py * py + pz * pz + uu + vv,
    uu, ux * vx + uy * vy + uz * vz, vv,
    px * ux + py * uy + pz * uz, px * vx + py * vy + pz * vz,
    weights[1]!, weights[2]!,
  );
}
