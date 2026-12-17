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
  const weights: [number, number, number] = [0, 0, 0];
  const point: [number, number, number] = [0, 0, 0];
  const normal: [number, number, number] = [0, 0, 0];

  /** Interpolate the texel's normal, which the gutter must not extrapolate. */
  function face(triangle: number): void {
    normal.fill(0);
    for (let k: number = 0; k < 3; ++k) {
      const v: number = 3 * sources[indices[3 * triangle + k]!]!;
      const w: number = Math.max(0, weights[k]!);
      for (let c: number = 0; c < 3; ++c)
        normal[c] = normal[c]! + w * normals[v +
        c]!;
    }
    const length: number = Math.hypot(normal[0], normal[1], normal[2]);
    for (let c: number = 0; c < 3; ++c) normal[c] = normal[c]! / length;
  }

  for (let i: number = 0; i < owners.length; ++i) {
    const t: number = owners[i]!;
    if (t < 0 || active[t] === 0) continue;
    weighHumanSkinTexel(unwrap, t, i % size, Math.floor(i / size), weights);
    point.fill(0);
    for (let k: number = 0; k < 3; ++k) {
      const v: number = 3 * sources[indices[3 * t + k]!]!;
      for (let c: number = 0; c < 3; ++c)
        point[c] = point[c]! + weights[k]! * positions[v +
        c]!;
    }
    face(t);
    heights[i] = height(point, normal, t, weights);
  }

  const pixels: Uint8Array = new Uint8Array(3 * owners.length);
  for (let i: number = 0; i < owners.length; ++i) {
    pixels[3 * i] = 128;
    pixels[3 * i + 1] = 128;
    pixels[3 * i + 2] = 255;
  }
  for (let i: number = 0; i < owners.length; ++i) {
    const t: number = owners[i]!;
    if (t < 0 || active[t] === 0) continue;
    const x: number = i % size;
    const chart: number = charts.chart[t]!;

    function slope(before: boolean, after: boolean, step: number): number {
      const a: number = before && same(i - step, chart) ? i - step : i;
      const b: number = after && same(i + step, chart) ? i + step : i;
      if (a === b) return 0;
      const rise: number = ((heights[b]! -
        heights[a]!) *
        density[chart]! *
        step) /
        (b -
        a);
      return Math.max(-SLOPE, Math.min(SLOPE, rise));
    }

    const along: number = slope(x > 0, x + 1 < size, 1);
    const down: number = slope(i >= size, i + size < owners.length, size);
    if (along === 0 && down === 0) continue;
    weighHumanSkinTexel(unwrap, t, x, (i - x) / size, weights);
    face(t);
    let tilt: number = 1;
    for (let axis: number = 0; axis < 2; ++axis) {
      let dot: number = 0;
      for (let c: number = 0; c < 3; ++c)
        dot += normal[c]! * charts.frames[9 * chart + 3 * axis + c]!;
      tilt = Math.min(tilt, dot * dot);
    }
    const gradient: number = Math.sqrt(1 - tilt);
    const nx: number = -along * gradient;
    const ny: number = -down * gradient;
    const length: number = Math.sqrt(nx * nx + ny * ny + 1);
    pixels[3 * i] = Math.round((nx / length + 1) * 127.5);
    pixels[3 * i + 1] = Math.round((ny / length + 1) * 127.5);
    pixels[3 * i + 2] = Math.round((1 / length + 1) * 127.5);
  }
  return pixels;

  /** Whether a neighbouring texel lies on one chart. */
  function same(texel: number, chart: number): boolean {
    return owners[texel]! >= 0 && charts.chart[owners[texel]!] === chart;
  }
}

/** UMA's largest stored slope. */
const SLOPE: number = 3.5;
