import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashSurface } from "./IHumanLashSurface";

/** Pack triangles within reach of the row's roots together with their bounding boxes. */
export function prepareHumanLashCrossing(
  surface: Pick<IHumanLashSurface, "indices" | "positions" | "ranges">,
  drafts: readonly { readonly seat: AutoMovieVector3Tuple }[],
  reach: number,
): (seat: AutoMovieVector3Tuple, path: Float64Array) => boolean {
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
  const hit: number[] = [];
  const ranges = surface.ranges?.(minY, maxY) ?? [[0, indices.length] as const];
  for (const [start, stop] of ranges)
    for (let t: number = start; t < stop; t += 3) {
      const a: number = 3 * indices[t]!;
      const b: number = 3 * indices[t + 1]!;
      const c: number = 3 * indices[t + 2]!;
      const ax: number = positions[a]!;
      const bx: number = positions[b]!;
      const cx: number = positions[c]!;
      if (Math.max(ax, bx, cx) < minX || Math.min(ax, bx, cx) > maxX) continue;
      const ay: number = positions[a + 1]!;
      const by: number = positions[b + 1]!;
      const cy: number = positions[c + 1]!;
      if (Math.max(ay, by, cy) < minY || Math.min(ay, by, cy) > maxY) continue;
      const az: number = positions[a + 2]!;
      const bz: number = positions[b + 2]!;
      const cz: number = positions[c + 2]!;
      if (Math.max(az, bz, cz) < minZ || Math.min(az, bz, cz) > maxZ) continue;
      hit.push(t);
    }
  const count: number = hit.length;
  const data: Float64Array = new Float64Array(15 * count);
  const zSpan: number = maxZ - minZ;
  const binSize: number = zSpan > 0 ? zSpan / Z_BINS : 1;
  const invBin: number = 1 / binSize;
  const bins: number[][] = Array.from({ length: Z_BINS }, (): number[] => []);
  for (let i: number = 0; i < count; ++i) {
    const t: number = hit[i]!;
    const va: number = indices[t]!;
    const vb: number = indices[t + 1]!;
    const vc: number = indices[t + 2]!;
    const a: number = 3 * va;
    const b: number = 3 * vb;
    const c: number = 3 * vc;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    const tMinZ: number = Math.min(az, bz, cz);
    const tMaxZ: number = Math.max(az, bz, cz);
    const o: number = 15 * i;
    data[o] = ax;
    data[o + 1] = ay;
    data[o + 2] = az;
    data[o + 3] = bx - ax;
    data[o + 4] = by - ay;
    data[o + 5] = bz - az;
    data[o + 6] = cx - ax;
    data[o + 7] = cy - ay;
    data[o + 8] = cz - az;
    data[o + 9] = Math.min(ax, bx, cx);
    data[o + 10] = Math.max(ax, bx, cx);
    data[o + 11] = Math.min(ay, by, cy);
    data[o + 12] = Math.max(ay, by, cy);
    data[o + 13] = tMinZ;
    data[o + 14] = tMaxZ;
    const b0: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((tMinZ - minZ) * invBin)));
    const b1: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((tMaxZ - minZ) * invBin)));
    for (let bin: number = b0; bin <= b1; ++bin) bins[bin]!.push(i);
  }
  const stamp: Uint32Array = new Uint32Array(count);
  let queryId: number = 0;
  return (seat, path) => pathHitsTriangles(
    seat, path, data, bins, stamp, ++queryId, minX, maxX, minY, maxY, minZ, maxZ, invBin,
  );
}

/** Ignore contact at the seat, but keep folds sharing only one corner with it. */
function pathHitsTriangles(
  seat: AutoMovieVector3Tuple,
  path: Float64Array,
  data: Float64Array,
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
      const v0x: number = data[o]!;
      const v0y: number = data[o + 1]!;
      const v0z: number = data[o + 2]!;
      const e1x: number = data[o + 3]!;
      const e1y: number = data[o + 4]!;
      const e1z: number = data[o + 5]!;
      const e2x: number = data[o + 6]!;
      const e2y: number = data[o + 7]!;
      const e2z: number = data[o + 8]!;
      for (let k: number = 1; k <= segments; ++k) {
        const ax: number = sx + path[3 * (k - 1)]!;
        const ay: number = sy + path[3 * (k - 1) + 1]!;
        const az: number = sz + path[3 * (k - 1) + 2]!;
        const dx: number = path[3 * k]! - path[3 * (k - 1)]!;
        const dy: number = path[3 * k + 1]! - path[3 * (k - 1) + 1]!;
        const dz: number = path[3 * k + 2]! - path[3 * (k - 1) + 2]!;
        const px: number = dy * e2z - dz * e2y;
        const py: number = dz * e2x - dx * e2z;
        const pz: number = dx * e2y - dy * e2x;
        const det: number = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-14) continue;
        const inv: number = 1 / det;
        const tx: number = ax - v0x;
        const ty: number = ay - v0y;
        const tz: number = az - v0z;
        const u: number = (tx * px + ty * py + tz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx: number = ty * e1z - tz * e1y;
        const qy: number = tz * e1x - tx * e1z;
        const qz: number = tx * e1y - ty * e1x;
        const v: number = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const s: number = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (s > 1e-5 && s <= 1 + 1e-5) return true;
      }
    }
  }
  return false;
}

/** Lateral bins along the eyelid width for O(1) crossing lookup per lash. */
const Z_BINS: number = 16;
