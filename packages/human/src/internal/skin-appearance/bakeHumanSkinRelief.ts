import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { weighHumanSkinTexel } from "../skin-charts/weighHumanSkinTexel";

/**
 * Bake a height over the rest surface into a tangent-space normal image.
 *
 * Each texel of an active triangle takes one height. Its slope is a central
 * difference inside its own chart, one-sided at the rim, as UMA's
 * `CSApplyNormalControl` differences its height channel. UMA's largest slope of
 * 3.5 bounds it.
 *
 * Chart coordinates are orthogonal projections, so their gradients on a
 * slanted surface are shorter than one. Render normalizes its tangent frame by
 * the longer of the two gradients. The stored slope is multiplied by that
 * length, so the shaded normal is the true surface gradient's. Positive green
 * follows increasing `v`, the image's row direction.
 *
 * @param unwrap The image layout.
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
  const { size, sources, indices, charts, density }: IHumanSkinUnwrap = unwrap;
  const chartOf: Int32Array = charts.chart;
  const frames: Float64Array = charts.frames;
  const heights: Float32Array = new Float32Array(owners.length);
  const gradients: Float32Array = new Float32Array(owners.length);
  const weights: [number, number, number] = [0, 0, 0];
  const point: [number, number, number] = [0, 0, 0];
  const normal: [number, number, number] = [0, 0, 0];

  for (let y: number = 0, i: number = 0; y < size; ++y) {
    for (let x: number = 0; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0 || active[t] === 0) continue;
      weighHumanSkinTexel(unwrap, t, x, y, weights);
      const tri: number = 3 * t;
      const v0: number = 3 * sources[indices[tri]!]!;
      const v1: number = 3 * sources[indices[tri + 1]!]!;
      const v2: number = 3 * sources[indices[tri + 2]!]!;
      const w0: number = weights[0]!;
      const w1: number = weights[1]!;
      const w2: number = weights[2]!;
      point[0] = w0 * positions[v0]! + w1 * positions[v1]! + w2 * positions[v2]!;
      point[1] = w0 * positions[v0 + 1]! + w1 * positions[v1 + 1]! + w2 * positions[v2 + 1]!;
      point[2] = w0 * positions[v0 + 2]! + w1 * positions[v1 + 2]! + w2 * positions[v2 + 2]!;
      // Interpolate the texel's normal without gutter extrapolation.
      const n0: number = w0 > 0 ? w0 : 0;
      const n1: number = w1 > 0 ? w1 : 0;
      const n2: number = w2 > 0 ? w2 : 0;
      const nxRaw: number = n0 * normals[v0]! + n1 * normals[v1]! + n2 * normals[v2]!;
      const nyRaw: number = n0 * normals[v0 + 1]! + n1 * normals[v1 + 1]! + n2 * normals[v2 + 1]!;
      const nzRaw: number = n0 * normals[v0 + 2]! + n1 * normals[v1 + 2]! + n2 * normals[v2 + 2]!;
      const nLen: number = Math.hypot(nxRaw, nyRaw, nzRaw);
      normal[0] = nxRaw / nLen;
      normal[1] = nyRaw / nLen;
      normal[2] = nzRaw / nLen;
      heights[i] = height(point, normal, t, weights);
      const chartBase: number = 9 * chartOf[t]!;
      const dot0: number =
        normal[0] * frames[chartBase]! +
        normal[1] * frames[chartBase + 1]! +
        normal[2] * frames[chartBase + 2]!;
      const dot1: number =
        normal[0] * frames[chartBase + 3]! +
        normal[1] * frames[chartBase + 4]! +
        normal[2] * frames[chartBase + 5]!;
      const tilt: number = Math.min(1, dot0 * dot0, dot1 * dot1);
      gradients[i] = Math.sqrt(1 - tilt);
    }
  }

  const pixels: Uint8Array = new Uint8Array(3 * owners.length);
  for (let i: number = 0, p: number = 0; i < owners.length; ++i, p += 3) {
    pixels[p] = 128;
    pixels[p + 1] = 128;
    pixels[p + 2] = 255;
  }
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    for (let x: number = 0; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0 || active[t] === 0) continue;
      const chart: number = chartOf[t]!;
      const chartDensity: number = density[chart]!;

      const oL: number = x > 0 ? owners[i - 1]! : -1;
      const aX: number = oL >= 0 && chartOf[oL] === chart ? i - 1 : i;
      const oR: number = x + 1 < size ? owners[i + 1]! : -1;
      const bX: number = oR >= 0 && chartOf[oR] === chart ? i + 1 : i;
      const along: number =
        aX === bX
          ? 0
          : Math.max(-SLOPE, Math.min(SLOPE, ((heights[bX]! - heights[aX]!) * chartDensity) / (bX - aX)));

      const oU: number = y > 0 ? owners[i - size]! : -1;
      const aY: number = oU >= 0 && chartOf[oU] === chart ? i - size : i;
      const oD: number = y + 1 < size ? owners[i + size]! : -1;
      const bY: number = oD >= 0 && chartOf[oD] === chart ? i + size : i;
      const down: number =
        aY === bY
          ? 0
          : Math.max(-SLOPE, Math.min(SLOPE, ((heights[bY]! - heights[aY]!) * chartDensity * size) / (bY - aY)));

      if (along === 0 && down === 0) continue;
      const gradient: number = gradients[i]!;
      const nx: number = -along * gradient;
      const ny: number = -down * gradient;
      const length: number = Math.sqrt(nx * nx + ny * ny + 1);
      const p: number = 3 * i;
      pixels[p] = Math.round((nx / length + 1) * 127.5);
      pixels[p + 1] = Math.round((ny / length + 1) * 127.5);
      pixels[p + 2] = Math.round((1 / length + 1) * 127.5);
    }
  }
  return pixels;
}

/** UMA's largest stored slope. */
const SLOPE: number = 3.5;
