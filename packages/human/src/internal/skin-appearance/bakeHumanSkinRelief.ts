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
  const heights: Float32Array = new Float32Array(owners.length);
  const gradients: Float32Array = new Float32Array(owners.length);
  const weights: [number, number, number] = [0, 0, 0];
  const point: [number, number, number] = [0, 0, 0];
  const normal: [number, number, number] = [0, 0, 0];

  /** Interpolate the texel's normal, which the gutter must not extrapolate. */
  function face(triangle: number): void {
    normal[0] = 0;
    normal[1] = 0;
    normal[2] = 0;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = 3 * sources[indices[3 * triangle + k]!]!;
      const w: number = weights[k]! > 0 ? weights[k]! : 0;
      normal[0] += w * normals[v]!;
      normal[1] += w * normals[v + 1]!;
      normal[2] += w * normals[v + 2]!;
    }
    const length: number = Math.hypot(normal[0], normal[1], normal[2]);
    normal[0] /= length;
    normal[1] /= length;
    normal[2] /= length;
  }

  for (let y: number = 0, i: number = 0; y < size; ++y) {
    for (let x: number = 0; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0 || active[t] === 0) continue;
      weighHumanSkinTexel(unwrap, t, x, y, weights);
      point[0] = 0;
      point[1] = 0;
      point[2] = 0;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = 3 * sources[indices[3 * t + k]!]!;
        const w: number = weights[k]!;
        point[0] += w * positions[v]!;
        point[1] += w * positions[v + 1]!;
        point[2] += w * positions[v + 2]!;
      }
      face(t);
      heights[i] = height(point, normal, t, weights);
      const chartBase: number = 9 * charts.chart[t]!;
      const dot0: number =
        normal[0] * charts.frames[chartBase]! +
        normal[1] * charts.frames[chartBase + 1]! +
        normal[2] * charts.frames[chartBase + 2]!;
      const dot1: number =
        normal[0] * charts.frames[chartBase + 3]! +
        normal[1] * charts.frames[chartBase + 4]! +
        normal[2] * charts.frames[chartBase + 5]!;
      const tilt: number = Math.min(1, dot0 * dot0, dot1 * dot1);
      gradients[i] = Math.sqrt(1 - tilt);
    }
  }

  const pixels: Uint8Array = new Uint8Array(3 * owners.length);
  for (let i: number = 0; i < owners.length; ++i) {
    pixels[3 * i] = 128;
    pixels[3 * i + 1] = 128;
    pixels[3 * i + 2] = 255;
  }
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    for (let x: number = 0; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0 || active[t] === 0) continue;
      const chart: number = charts.chart[t]!;
      const chartDensity: number = density[chart]!;

      const aX: number = x > 0 && same(i - 1, chart) ? i - 1 : i;
      const bX: number = x + 1 < size && same(i + 1, chart) ? i + 1 : i;
      const along: number =
        aX === bX
          ? 0
          : Math.max(-SLOPE, Math.min(SLOPE, ((heights[bX]! - heights[aX]!) * chartDensity) / (bX - aX)));

      const aY: number = y > 0 && same(i - size, chart) ? i - size : i;
      const bY: number = y + 1 < size && same(i + size, chart) ? i + size : i;
      const down: number =
        aY === bY
          ? 0
          : Math.max(-SLOPE, Math.min(SLOPE, ((heights[bY]! - heights[aY]!) * chartDensity * size) / (bY - aY)));

      if (along === 0 && down === 0) continue;
      const gradient: number = gradients[i]!;
      const nx: number = -along * gradient;
      const ny: number = -down * gradient;
      const length: number = Math.sqrt(nx * nx + ny * ny + 1);
      pixels[3 * i] = Math.round((nx / length + 1) * 127.5);
      pixels[3 * i + 1] = Math.round((ny / length + 1) * 127.5);
      pixels[3 * i + 2] = Math.round((1 / length + 1) * 127.5);
    }
  }
  return pixels;

  /** Whether a neighbouring texel lies on one chart. */
  function same(texel: number, chart: number): boolean {
    return owners[texel]! >= 0 && charts.chart[owners[texel]!] === chart;
  }
}

/** UMA's largest stored slope. */
const SLOPE: number = 3.5;
