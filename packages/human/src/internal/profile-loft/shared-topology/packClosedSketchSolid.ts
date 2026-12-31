import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import { SKETCH_LEAF_TRIANGLES } from "./SKETCH_LEAF_TRIANGLES";

/**
 * Pack a closed loft sketch (`rows` + optional `start`/`end` cap centers) into a flat typed-array
 * solid with a packed triangle hierarchy and outward-oriented triangle normals.
 */
export function packClosedSketchSolid(
  sketch: IHumanSkinSketch,
  mirrorX: boolean,
  owner: number,
  capStart: boolean = true,
  capEnd: boolean = true,
): IPackedSketchSolid {
  const rows = sketch.rows;
  const rCount: number = rows.length;
  const cCount: number = rows[0]!.length;
  const places = sketch.places;

  // Compute global center and bounding box + verify winding sign from signed volume.
  let x0: number = Infinity;
  let x1: number = -Infinity;
  let y0: number = Infinity;
  let y1: number = -Infinity;
  let z0: number = Infinity;
  let z1: number = -Infinity;
  const vx: Float64Array = new Float64Array(rCount * cCount);
  const vy: Float64Array = new Float64Array(rCount * cCount);
  const vz: Float64Array = new Float64Array(rCount * cCount);
  let meanX: number = 0;
  let meanY: number = 0;
  let meanZ: number = 0;
  for (let r: number = 0; r < rCount; ++r) {
    const row = rows[r]!;
    for (let c: number = 0; c < cCount; ++c) {
      const p = row[c]!;
      const px: number = mirrorX ? -p[0] : p[0];
      const py: number = p[1];
      const pz: number = p[2];
      const idx: number = r * cCount + c;
      vx[idx] = px;
      vy[idx] = py;
      vz[idx] = pz;
      meanX += px;
      meanY += py;
      meanZ += pz;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
      if (pz < z0) z0 = pz;
      if (pz > z1) z1 = pz;
    }
  }
  const totalPts: number = rCount * cCount;
  meanX /= totalPts;
  meanY /= totalPts;
  meanZ /= totalPts;

  const startCap: readonly [number, number, number] = sketch.start
    ? [mirrorX ? -sketch.start[0] : sketch.start[0], sketch.start[1], sketch.start[2]]
    : (() => {
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        for (let c: number = 0; c < cCount; ++c) {
          sx += vx[c]!;
          sy += vy[c]!;
          sz += vz[c]!;
        }
        return [sx / cCount, sy / cCount, sz / cCount] as const;
      })();
  const endCap: readonly [number, number, number] = sketch.end
    ? [mirrorX ? -sketch.end[0] : sketch.end[0], sketch.end[1], sketch.end[2]]
    : (() => {
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        const off: number = (rCount - 1) * cCount;
        for (let c: number = 0; c < cCount; ++c) {
          sx += vx[off + c]!;
          sy += vy[off + c]!;
          sz += vz[off + c]!;
        }
        return [sx / cCount, sy / cCount, sz / cCount] as const;
      })();

  // Determine outward normal orientation from signed volume relative to mean center.
  let volCheck: number = 0;

  // The poles may lie outside the grid, especially on pointed profiles.
  for (const cap of [capStart ? startCap : undefined, capEnd ? endCap : undefined]) {
    if (cap === undefined) continue;
    x0 = Math.min(x0, cap[0]);
    x1 = Math.max(x1, cap[0]);
    y0 = Math.min(y0, cap[1]);
    y1 = Math.max(y1, cap[1]);
    z0 = Math.min(z0, cap[2]);
    z1 = Math.max(z1, cap[2]);
  }
  const maxTris: number = (2 * (rCount - 1) + Number(capStart) + Number(capEnd)) * cCount;
  const ax: Float64Array = new Float64Array(maxTris);
  const ay: Float64Array = new Float64Array(maxTris);
  const az: Float64Array = new Float64Array(maxTris);
  const e1x: Float64Array = new Float64Array(maxTris);
  const e1y: Float64Array = new Float64Array(maxTris);
  const e1z: Float64Array = new Float64Array(maxTris);
  const e2x: Float64Array = new Float64Array(maxTris);
  const e2y: Float64Array = new Float64Array(maxTris);
  const e2z: Float64Array = new Float64Array(maxTris);
  const nx: Float64Array = new Float64Array(maxTris);
  const ny: Float64Array = new Float64Array(maxTris);
  const nz: Float64Array = new Float64Array(maxTris);
  const triStation: Float64Array = new Float64Array(maxTris);
  const triShare: Float64Array = new Float64Array(maxTris);
  let tCount: number = 0;
  const pushTri = (
    p0x: number, p0y: number, p0z: number,
    p1x: number, p1y: number, p1z: number,
    p2x: number, p2y: number, p2z: number,
    st: number, sh: number,
  ): void => {
    const u1x: number = p1x - p0x, u1y: number = p1y - p0y, u1z: number = p1z - p0z;
    const u2x: number = p2x - p0x, u2y: number = p2y - p0y, u2z: number = p2z - p0z;
    const crx: number = u1y * u2z - u1z * u2y;
    const cry: number = u1z * u2x - u1x * u2z;
    const crz: number = u1x * u2y - u1y * u2x;
    const len: number = AutoMovieGeometryMath.hypot(crx, cry, crz);
    if (len <= 1e-12) return;
    volCheck += (p0x - meanX) * crx + (p0y - meanY) * cry + (p0z - meanZ) * crz;
    ax[tCount] = p0x;
    ay[tCount] = p0y;
    az[tCount] = p0z;
    e1x[tCount] = u1x;
    e1y[tCount] = u1y;
    e1z[tCount] = u1z;
    e2x[tCount] = u2x;
    e2y[tCount] = u2y;
    e2z[tCount] = u2z;
    const inv: number = 1 / len;
    nx[tCount] = crx * inv;
    ny[tCount] = cry * inv;
    nz[tCount] = crz * inv;
    triStation[tCount] = st;
    triShare[tCount] = sh;
    ++tCount;
  };

  // Band 0: start cap (only when closed at start!)
  {
    if (capStart) {
      const st0: number = places ? places[0]! : 0;
      for (let c: number = 0; c < cCount; ++c) {
        const cn: number = c + 1 === cCount ? 0 : c + 1;
        pushTri(
          startCap[0], startCap[1], startCap[2],
          vx[cn]!, vy[cn]!, vz[cn]!,
          vx[c]!, vy[c]!, vz[c]!,
          st0,
          (c + 0.5) / cCount,
        );
      }
    }
  }

  // Bands 1..rCount-1: lateral strips
  for (let r: number = 0; r < rCount - 1; ++r) {
    const o0: number = r * cCount;
    const o1: number = (r + 1) * cCount;
    const st: number = places ? 0.5 * (places[r]! + places[r + 1]!) : r + 0.5;
    for (let c: number = 0; c < cCount; ++c) {
      const cn: number = c + 1 === cCount ? 0 : c + 1;
      const sh: number = (c + 0.5) / cCount;
      const a0: number = o0 + c;
      const b0: number = o0 + cn;
      const c0: number = o1 + cn;
      const d0: number = o1 + c;
      pushTri(vx[a0]!, vy[a0]!, vz[a0]!, vx[b0]!, vy[b0]!, vz[b0]!, vx[c0]!, vy[c0]!, vz[c0]!, st, sh);
      pushTri(vx[a0]!, vy[a0]!, vz[a0]!, vx[c0]!, vy[c0]!, vz[c0]!, vx[d0]!, vy[d0]!, vz[d0]!, st, sh);
    }
  }

  // Final band: end cap (only when closed at end!)
  {
    if (capEnd) {
      const off: number = (rCount - 1) * cCount;
      const stE: number = places ? places[rCount - 1]! : rCount - 1;
      for (let c: number = 0; c < cCount; ++c) {
        const cn: number = c + 1 === cCount ? 0 : c + 1;
        pushTri(
          endCap[0], endCap[1], endCap[2],
          vx[off + c]!, vy[off + c]!, vz[off + c]!,
          vx[off + cn]!, vy[off + cn]!, vz[off + cn]!,
          stE,
          (c + 0.5) / cCount,
        );
      }
    }
  }

  // Include both halves of a twisted cell and the poles when deciding
  // the sign. A collapsed first half supplies no orientation by itself.
  if (volCheck < 0) for (let i: number = 0; i < tCount; ++i) {
    [e1x[i], e2x[i]] = [e2x[i]!, e1x[i]!];
    [e1y[i], e2y[i]] = [e2y[i]!, e1y[i]!];
    [e1z[i], e2z[i]] = [e2z[i]!, e1z[i]!];
    nx[i] = -nx[i]!;
    ny[i] = -ny[i]!;
    nz[i] = -nz[i]!;
  }

  // Group only emitted faces. A collapsed quad can contribute zero or one
  // triangle, so column offsets cannot address this stream reliably.
  const leaves: number = Math.ceil(tCount / SKETCH_LEAF_TRIANGLES);
  let firstLeaf: number = 1;
  while (firstLeaf < leaves) firstLeaf *= 2;
  const bounds: Float64Array = new Float64Array(6 * (firstLeaf + leaves));
  for (let node: number = firstLeaf; node < firstLeaf + leaves; ++node) {
    const first: number = (node - firstLeaf) * SKETCH_LEAF_TRIANGLES;
    const end: number = Math.min(tCount, first + SKETCH_LEAF_TRIANGLES);
    const off: number = node * 6;
    for (let axis: number = 0; axis < 3; ++axis) {
      const a = axis === 0 ? ax : axis === 1 ? ay : az;
      const u = axis === 0 ? e1x : axis === 1 ? e1y : e1z;
      const v = axis === 0 ? e2x : axis === 1 ? e2y : e2z;
      let lo: number = Infinity;
      let hi: number = -Infinity;
      for (let i: number = first; i < end; ++i) {
        const p: number = a[i]!;
        lo = Math.min(lo, p, p + u[i]!, p + v[i]!);
        hi = Math.max(hi, p, p + u[i]!, p + v[i]!);
      }
      bounds[off + axis * 2] = lo;
      bounds[off + axis * 2 + 1] = hi;
    }
  }
  for (let node: number = firstLeaf - 1; node > 0; --node) {
    const left: number = node * 12;
    const right: number = left + 6;
    for (let axis: number = 0; axis < 6; axis += 2) {
      const i: number = left + axis;
      const j: number = node * 6 + axis;
      const lo: number = left < bounds.length ? bounds[i]! : Infinity;
      const hi: number = left < bounds.length ? bounds[i + 1]! : -Infinity;
      bounds[j] = right < bounds.length ? Math.min(lo, bounds[i + 6]!) : lo;
      bounds[j + 1] = right < bounds.length ? Math.max(hi, bounds[i + 7]!) : hi;
    }
  }

  return {
    sketch,
    mirrorX,
    owner,
    x0,
    x1,
    y0,
    y1,
    z0,
    z1,
    bounds,
    firstLeaf,
    triangleCount: tCount,
    vx,
    vy,
    vz,
    gridRows: rCount,
    gridCols: cCount,
    ax,
    ay,
    az,
    e1x,
    e1y,
    e1z,
    e2x,
    e2y,
    e2z,
    nx,
    ny,
    nz,
    triStation,
    triShare,
  };
}
