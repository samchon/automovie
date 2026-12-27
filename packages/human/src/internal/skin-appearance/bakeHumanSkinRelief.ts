import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import type { prepareHumanReliefRows } from "./prepareHumanReliefRows";

/**
 * Bake a height over the rest surface into a tangent-space normal image.
 *
 * Each texel of an active triangle takes one height. Its slope is a central
 * difference inside its own chart, one-sided at the rim.
 *
 * Chart coordinates are orthogonal projections, so their gradients on a
 * slanted surface are shorter than one. Render normalizes its tangent frame by
 * the longer of the two gradients. The stored slope is multiplied by that
 * length, so the shaded normal is the true surface gradient's. Positive green
 * follows increasing `v`, the image's row direction.
 *
 * Streams over a 3-row Float32 ring buffer (`6 * size * 4` bytes) instead of
 * allocating full-image height and gradient buffers, preserving exact Float32
 * rounding, chart boundaries, inactive-neighbor zeros, and row-major height
 * callback order.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): the difference
 *
 * @param unwrap The image layout.
 * @param rows The rolling window of heights and slopes, as wide as the image.
 * @param owners Triangle per texel.
 * @param positions Flat prepared rest positions, metres.
 * @param normals Flat prepared unit normals.
 * @param active One for every triangle that may carry height.
 * @param height Height in metres at a rest point, given its unit normal and the
 *   texel's triangle and weights.
 * @returns RGB bytes in row order, flat where no triangle is active.
 */
export function bakeHumanSkinRelief(
  unwrap: IHumanSkinUnwrap,
  { heights, gradients }: ReturnType<typeof prepareHumanReliefRows>,
  owners: Int32Array,
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  active: Uint8Array,
  height: (
    point: readonly number[],
    normal: readonly number[],
    triangle: number,
    weights: readonly [number, number, number],
  ) => number,
): Uint8Array {
  const { size, sources, indices, uvs, charts, density }: IHumanSkinUnwrap = unwrap;
  const chartOf: Int32Array = charts.chart;
  const frames: Float64Array = charts.frames;
  const weights: [number, number, number] = [0, 0, 0];
  const point: [number, number, number] = [0, 0, 0];
  const normal: [number, number, number] = [0, 0, 0];

  const pixels: Uint8Array = new Uint8Array(3 * owners.length);
  for (let i: number = 0, p: number = 0; i < owners.length; ++i, p += 3) {
    pixels[p] = 128;
    pixels[p + 1] = 128;
    pixels[p + 2] = 255;
  }

  // Cache the active scanline triangle's UV basis, corner geometry, and chart
  // frame so consecutive texels on the same triangle skip repeated lookups.
  let lastT: number = -1;
  let u0: number = 0;
  let v0: number = 0;
  let ux: number = 0;
  let uy: number = 0;
  let vx: number = 0;
  let vy: number = 0;
  let area: number = 1;
  let p0x: number = 0;
  let p0y: number = 0;
  let p0z: number = 0;
  let p1x: number = 0;
  let p1y: number = 0;
  let p1z: number = 0;
  let p2x: number = 0;
  let p2y: number = 0;
  let p2z: number = 0;
  let n0x: number = 0;
  let n0y: number = 0;
  let n0z: number = 0;
  let n1x: number = 0;
  let n1y: number = 0;
  let n1z: number = 0;
  let n2x: number = 0;
  let n2y: number = 0;
  let n2z: number = 0;
  let f0x: number = 0;
  let f0y: number = 0;
  let f0z: number = 0;
  let f1x: number = 0;
  let f1y: number = 0;
  let f1z: number = 0;

  function sampleRow(y: number): void {
    const slotBase: number = (y % 3) * size;
    const vTex: number = (y + 0.5) / size;
    for (let x: number = 0, i: number = y * size; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0 || active[t] === 0) {
        // Reused ring slots must stay zero in both buffers so active neighbors on
        // the same chart read 0 across inactive triangles and no stale state bleeds
        // across 3-row wraparound, matching zero-initialized full-image arrays.
        heights[slotBase + x] = 0;
        gradients[slotBase + x] = 0;
        continue;
      }
      if (t !== lastT) {
        lastT = t;
        const tri: number = 3 * t;
        const c0: number = indices[tri]!;
        const c1: number = indices[tri + 1]!;
        const c2: number = indices[tri + 2]!;
        const a: number = 2 * c0;
        const b: number = 2 * c1;
        const c: number = 2 * c2;
        u0 = uvs[a]!;
        v0 = uvs[a + 1]!;
        ux = uvs[b]! - u0;
        uy = uvs[b + 1]! - v0;
        vx = uvs[c]! - u0;
        vy = uvs[c + 1]! - v0;
        area = ux * vy - uy * vx;
        const s0: number = 3 * sources[c0]!;
        const s1: number = 3 * sources[c1]!;
        const s2: number = 3 * sources[c2]!;
        p0x = positions[s0]!;
        p0y = positions[s0 + 1]!;
        p0z = positions[s0 + 2]!;
        p1x = positions[s1]!;
        p1y = positions[s1 + 1]!;
        p1z = positions[s1 + 2]!;
        p2x = positions[s2]!;
        p2y = positions[s2 + 1]!;
        p2z = positions[s2 + 2]!;
        n0x = normals[s0]!;
        n0y = normals[s0 + 1]!;
        n0z = normals[s0 + 2]!;
        n1x = normals[s1]!;
        n1y = normals[s1 + 1]!;
        n1z = normals[s1 + 2]!;
        n2x = normals[s2]!;
        n2y = normals[s2 + 1]!;
        n2z = normals[s2 + 2]!;
        const chartBase: number = 9 * chartOf[t]!;
        f0x = frames[chartBase]!;
        f0y = frames[chartBase + 1]!;
        f0z = frames[chartBase + 2]!;
        f1x = frames[chartBase + 3]!;
        f1y = frames[chartBase + 4]!;
        f1z = frames[chartBase + 5]!;
      }
      const px: number = (x + 0.5) / size - u0;
      const py: number = vTex - v0;
      const w1: number = (px * vy - py * vx) / area;
      const w2: number = (ux * py - uy * px) / area;
      const w0: number = 1 - w1 - w2;
      weights[0] = w0;
      weights[1] = w1;
      weights[2] = w2;
      point[0] = w0 * p0x + w1 * p1x + w2 * p2x;
      point[1] = w0 * p0y + w1 * p1y + w2 * p2y;
      point[2] = w0 * p0z + w1 * p1z + w2 * p2z;
      // Interpolate the texel's normal without gutter extrapolation.
      const m0: number = w0 > 0 ? w0 : 0;
      const m1: number = w1 > 0 ? w1 : 0;
      const m2: number = w2 > 0 ? w2 : 0;
      const nxRaw: number = m0 * n0x + m1 * n1x + m2 * n2x;
      const nyRaw: number = m0 * n0y + m1 * n1y + m2 * n2y;
      const nzRaw: number = m0 * n0z + m1 * n1z + m2 * n2z;
      const nLen: number = Math.sqrt(nxRaw * nxRaw + nyRaw * nyRaw + nzRaw * nzRaw);
      const nx: number = nxRaw / nLen;
      const ny: number = nyRaw / nLen;
      const nz: number = nzRaw / nLen;
      normal[0] = nx;
      normal[1] = ny;
      normal[2] = nz;
      heights[slotBase + x] = height(point, normal, t, weights);
      const dot0: number = nx * f0x + ny * f0y + nz * f0z;
      const dot1: number = nx * f1x + ny * f1y + nz * f1z;
      const tilt: number = Math.min(1, dot0 * dot0, dot1 * dot1);
      gradients[slotBase + x] = Math.sqrt(1 - tilt);
    }
  }

  function shadeRow(y: number): void {
    const curSlot: number = (y % 3) * size;
    const upSlot: number = y > 0 ? ((y - 1) % 3) * size : curSlot;
    const dnSlot: number = y + 1 < size ? ((y + 1) % 3) * size : curSlot;
    for (let x: number = 0, i: number = y * size; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0 || active[t] === 0) continue;
      const chart: number = chartOf[t]!;
      const chartDensity: number = density[chart]!;

      const oL: number = x > 0 ? owners[i - 1]! : -1;
      const aX: number = oL >= 0 && chartOf[oL] === chart ? x - 1 : x;
      const oR: number = x + 1 < size ? owners[i + 1]! : -1;
      const bX: number = oR >= 0 && chartOf[oR] === chart ? x + 1 : x;
      const along: number =
        aX === bX
          ? 0
          : ((heights[curSlot + bX]! - heights[curSlot + aX]!) * chartDensity) / (bX - aX);

      const oU: number = y > 0 ? owners[i - size]! : -1;
      const hasU: boolean = oU >= 0 && chartOf[oU] === chart;
      const oD: number = y + 1 < size ? owners[i + size]! : -1;
      const hasD: boolean = oD >= 0 && chartOf[oD] === chart;
      const spanY: number = (hasU ? size : 0) + (hasD ? size : 0);
      const hA: number = hasU ? heights[upSlot + x]! : heights[curSlot + x]!;
      const hB: number = hasD ? heights[dnSlot + x]! : heights[curSlot + x]!;
      const down: number =
        spanY === 0
          ? 0
          : ((hB - hA) * chartDensity * size) / spanY;

      if (along === 0 && down === 0) continue;
      const gradient: number = gradients[curSlot + x]!;
      const nx: number = -along * gradient;
      const ny: number = -down * gradient;
      const length: number = Math.sqrt(nx * nx + ny * ny + 1);
      const p: number = 3 * i;
      pixels[p] = Math.round((nx / length + 1) * 127.5);
      pixels[p + 1] = Math.round((ny / length + 1) * 127.5);
      pixels[p + 2] = Math.round((1 / length + 1) * 127.5);
    }
  }

  if (size > 0) sampleRow(0);
  for (let y: number = 0; y < size; ++y) {
    if (y + 1 < size) sampleRow(y + 1);
    shadeRow(y);
  }
  return pixels;
}
