import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashSurface } from "./IHumanLashSurface";

/** Pack triangles within reach of the row's roots together with their bounding boxes. */
export function prepareHumanLashCrossing(
  surface: Pick<IHumanLashSurface, "indices" | "positions" | "ranges">,
  drafts: readonly { readonly seat: AutoMovieVector3Tuple }[],
  reach: number,
): (seat: AutoMovieVector3Tuple, path: Float64Array) => boolean {
  if (drafts.length === 0) return () => false;
  const { positions, indices }: typeof surface = surface;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const { seat } of drafts) {
    if (seat[0] - reach < minX) minX = seat[0] - reach;
    if (seat[0] + reach > maxX) maxX = seat[0] + reach;
    if (seat[1] - reach < minY) minY = seat[1] - reach;
    if (seat[1] + reach > maxY) maxY = seat[1] + reach;
    if (seat[2] - reach < minZ) minZ = seat[2] - reach;
    if (seat[2] + reach > maxZ) maxZ = seat[2] + reach;
  }
  const data: number[] = [];
  const zSpan: number = maxZ - minZ;
  const invBin: number = zSpan > 0 ? 1 / (zSpan / Z_BINS) : 1;
  let bins: number[][] | undefined;
  const ranges = surface.ranges?.(minY, maxY) ?? [[0, indices.length] as const];
  for (const [start, stop] of ranges)
    for (let t: number = start; t < stop; t += 3) {
      const a: number = 3 * indices[t]!;
      const b: number = 3 * indices[t + 1]!;
      const c: number = 3 * indices[t + 2]!;
      const ax: number = positions[a]!;
      const bx: number = positions[b]!;
      const cx: number = positions[c]!;
      const highX: number = Math.max(ax, bx, cx);
      const lowX: number = Math.min(ax, bx, cx);
      if (highX < minX || lowX > maxX) continue;
      const ay: number = positions[a + 1]!;
      const by: number = positions[b + 1]!;
      const cy: number = positions[c + 1]!;
      const highY: number = Math.max(ay, by, cy);
      const lowY: number = Math.min(ay, by, cy);
      if (highY < minY || lowY > maxY) continue;
      const az: number = positions[a + 2]!;
      const bz: number = positions[b + 2]!;
      const cz: number = positions[c + 2]!;
      const highZ: number = Math.max(az, bz, cz);
      const lowZ: number = Math.min(az, bz, cz);
      if (highZ < minZ || lowZ > maxZ) continue;
      const i: number = data.length / 15;
      data.push(
        ax, ay, az, bx, by, bz, cx, cy, cz,
        lowX, highX, lowY, highY, lowZ, highZ,
      );
      bins ??= Array.from({ length: Z_BINS }, (): number[] => []);
      const b0: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((lowZ - minZ) * invBin)));
      const b1: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((highZ - minZ) * invBin)));
      for (let bin: number = b0; bin <= b1; ++bin) bins[bin]!.push(i);
    }
  if (!bins) return () => false;
  const occupied: number[][] = bins;
  const stamp: Uint32Array = new Uint32Array(data.length / 15);
  let queryId: number = 0;
  return (seat, path) => pathHitsTriangles(
    seat, path, data, occupied, stamp, ++queryId, minX, maxX, minY, maxY, minZ, maxZ, invBin,
  );
}

/** Ignore contact at the seat, but keep folds sharing only one corner with it. */
function pathHitsTriangles(
  seat: AutoMovieVector3Tuple,
  path: Float64Array,
  data: readonly number[],
  bins: readonly (readonly number[])[],
  stamp: Uint32Array,
  queryId: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  invBin: number,
): boolean {
  const { orient3d } = AutoMovieGeometryBinary64Operations;
  const segments = path.length / 3 - 1;
  const sx: number = seat[0];
  const sy: number = seat[1];
  const sz: number = seat[2];
  let pMinX: number = sx;
  let pMaxX: number = sx;
  let pMinY: number = sy;
  let pMaxY: number = sy;
  let pMinZ: number = sz;
  let pMaxZ: number = sz;
  for (let k: number = 1; k <= segments; ++k) {
    const px: number = sx + path[3 * k]!;
    const py: number = sy + path[3 * k + 1]!;
    const pz: number = sz + path[3 * k + 2]!;
    if (px < pMinX) pMinX = px;
    if (px > pMaxX) pMaxX = px;
    if (py < pMinY) pMinY = py;
    if (py > pMaxY) pMaxY = py;
    if (pz < pMinZ) pMinZ = pz;
    if (pz > pMaxZ) pMaxZ = pz;
  }
  if (pMaxX < minX || pMinX > maxX || pMaxY < minY || pMinY > maxY || pMaxZ < minZ || pMinZ > maxZ)
    return false;
  const b0: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((pMinZ - minZ) * invBin)));
  const b1: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((pMaxZ - minZ) * invBin)));
  for (let bin: number = b0; bin <= b1; ++bin) {
    const list: readonly number[] = bins[bin]!;
    for (let idx: number = 0; idx < list.length; ++idx) {
      const i: number = list[idx]!;
      if (stamp[i] === queryId) continue;
      stamp[i] = queryId;
      const o: number = 15 * i;
      if (data[o + 10]! < pMinX || data[o + 9]! > pMaxX) continue;
      if (data[o + 12]! < pMinY || data[o + 11]! > pMaxY) continue;
      if (data[o + 14]! < pMinZ || data[o + 13]! > pMaxZ) continue;
      const ax: number = data[o]!;
      const ay: number = data[o + 1]!;
      const az: number = data[o + 2]!;
      const bx: number = data[o + 3]!;
      const by: number = data[o + 4]!;
      const bz: number = data[o + 5]!;
      const cx: number = data[o + 6]!;
      const cy: number = data[o + 7]!;
      const cz: number = data[o + 8]!;
      let px: number = sx + path[0]!;
      let py: number = sy + path[1]!;
      let pz: number = sz + path[2]!;
      for (let k: number = 1; k <= segments; ++k) {
        const qx: number = sx + path[3 * k]!;
        const qy: number = sy + path[3 * k + 1]!;
        const qz: number = sz + path[3 * k + 2]!;
        // Preserve the open start and closed end of the accepted segment
        // (1e-5, 1 + 1e-5]. A volume cutoff would depend on mesh scale.
        const dx = (qx - px) * 1e-5;
        const dy = (qy - py) * 1e-5;
        const dz = (qz - pz) * 1e-5;
        const first = orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, px + dx, py + dy, pz + dz);
        if (first !== 0) {
          const last = orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, qx + dx, qy + dy, qz + dz);
          if (first > 0 ? last <= 0 : last >= 0) {
            // A line through the closed triangle sees each oriented edge
            // on the same side. Keep edge and corner hits, in either winding.
            const ab = orient3d(px, py, pz, qx, qy, qz, ax, ay, az, bx, by, bz);
            const bc = orient3d(px, py, pz, qx, qy, qz, bx, by, bz, cx, cy, cz);
            if ((ab >= 0 && bc >= 0) || (ab <= 0 && bc <= 0)) {
              const ca = orient3d(px, py, pz, qx, qy, qz, cx, cy, cz, ax, ay, az);
              if ((ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0))
                return true;
            }
          }
        }
        px = qx;
        py = qy;
        pz = qz;
      }
    }
  }
  return false;
}

/** Lateral bins along the eyelid width for O(1) crossing lookup per lash. */
const Z_BINS: number = 16;
