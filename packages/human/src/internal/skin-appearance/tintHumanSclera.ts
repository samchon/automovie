import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanEyePattern } from "./IHumanEyePattern";
import { decodeHumanSrgb } from "./decodeHumanSrgb";
import { growHumanVessels } from "./growHumanVessels";
import { streamHumanPattern } from "./streamHumanPattern";

/**
 * Tint the white of an eye by its tissue, over an image centred on its iris.
 *
 * Fine capillaries lie over slower variations of the pigment. The white reddens away from
 * the iris toward the corners of the eye. Vessels show under the tissue, stronger and
 * weaker along their way, and not as solid lines.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the base layer of its sclera, ported.
 *   It writes sRGB bytes around the white 190, 190, 186, and here they are factors over it
 *
 * @param size Image edge, pixels.
 * @param scale Iris radii per pixel.
 * @param seed Pattern of the person.
 * @param pattern Number of vessels of this eye and its redness, which scales all that is blood.
 * @param radialBounds Optional `[minIrisRadii, maxIrisRadii]` annulus to compute when
 *   pixels inside the iris or beyond the equator are overwritten or unread by the caller.
 * @returns Three linear factors over the white of an eye per pixel.
 */
export function tintHumanSclera(
  size: number,
  scale: number,
  seed: number,
  { vessels: trunks, redness }: Pick<IHumanEyePattern, "redness" | "vessels">,
  radialBounds?: readonly [minRadius: number, maxRadius: number],
): Float32Array {
  const pixel: number = LIMBUS * scale;
  const random: () => number = streamHumanPattern(seed);
  const vessels: Float32Array | null = growHumanVessels(
    size,
    pixel,
    trunks,
    random,
    redness !== 0 && trunks !== 0,
  );
  // Draw all 10 noise lattices in the exact original stream order:
  // 4 tissue grids, then 3 web grids, then 3 fine grids.
  const tissueGrids: readonly IGrid[] = prepareGrids(random, size, pixel, 1, [
    [12, 0.53],
    [25, 0.29],
    [61, 0.15],
    [133, 0.09],
  ]);
  const capillaryGrids: readonly IGrid[] = [
    ...prepareGrids(random, size, pixel, 1, [
      [53, 0.56],
      [96, 0.32],
      [159, 0.22],
    ]),
    ...prepareGrids(random, size, pixel, 4, [
      [44, 0.26],
      [115, 0.19],
      [220, 0.12],
    ]),
  ];
  const out: Float32Array = new Float32Array(3 * size * size);
  const tissueRow: Float64Array = new Float64Array(size);
  const capillaryRow: Float64Array = new Float64Array(size);
  const half: number = size / 2;
  const white0: number = WHITE[0];
  const white1: number = WHITE[1];
  const white2: number = WHITE[2];
  const invWhiteLinear0: number = 1 / WHITE_LINEAR[0]!;
  const invWhiteLinear1: number = 1 / WHITE_LINEAR[1]!;
  const invWhiteLinear2: number = 1 / WHITE_LINEAR[2]!;
  const inv255: number = 1 / 255;
  const minPx: number = radialBounds !== undefined && radialBounds[0] > 0 ? radialBounds[0] / scale : 0;
  const maxPx: number = radialBounds !== undefined && radialBounds[1] < Infinity ? radialBounds[1] / scale : Infinity;
  const minPx2: number = minPx * minPx;
  const maxPx2: number = maxPx * maxPx;

  function shadeSpan(y: number, py2: number, xStart: number, xEnd: number): void {
    if (xStart >= xEnd) return;
    accumulateRow(tissueGrids, y, xStart, xEnd, tissueRow);
    accumulateRow(capillaryGrids, y, xStart, xEnd, capillaryRow);
    const rowBase: number = y * size;
    for (let x: number = xStart, at: number = rowBase + xStart; x < xEnd; ++x, ++at) {
      const px: number = pixel * (x + 0.5 - half);
      const radius: number = Math.sqrt(px * px + py2);
      const shade: number = tissueRow[x]!;
      const capillary: number = capillaryRow[x]!;
      const d: number = radius + 1.25 * shade;
      const depth: number = redness * (
        0.36 * smoothstep(5.7, 13, d) +
        0.64 * smoothstep(10.4, 14.7, d)
      );
      const absCap: number = capillary < 0 ? -capillary : capillary;
      const network: number = 1 - smoothstep(0, 0.32, absCap);
      const variation: number = 6 * shade + 4 * capillary;
      let vessel: number = 0;
      if (vessels !== null) {
        const v: number = vessels[at]!;
        if (v !== 0) {
          const factor: number = 0.88 + 0.66 * shade + 0.55 * capillary;
          if (factor > 0)
            vessel = redness * smoothstep(4.8, 7.2, radius) * v * factor;
        }
      }
      const blush: number = 8 * redness * network + 33 * vessel + 12 * shade;
      const b0: number = white0 + variation + 6 * depth + 2 * vessel;
      const b1: number = white1 + variation - 45 * depth - blush;
      const b2: number = white2 + variation - 50 * depth - blush;
      const p: number = 3 * at;
      out[p] = decodeSrgbFloat32(b0 <= 0 ? 0 : b0 >= 255 ? 1 : b0 * inv255) * invWhiteLinear0;
      out[p + 1] = decodeSrgbFloat32(b1 <= 0 ? 0 : b1 >= 255 ? 1 : b1 * inv255) * invWhiteLinear1;
      out[p + 2] = decodeSrgbFloat32(b2 <= 0 ? 0 : b2 >= 255 ? 1 : b2 * inv255) * invWhiteLinear2;
    }
  }

  for (let y: number = 0; y < size; ++y) {
    const up: number = y + 0.5 - half;
    const up2: number = up * up;
    if (up2 > maxPx2) continue;
    const py: number = pixel * up;
    const py2: number = py * py;
    let xStart: number = 0;
    let xEnd: number = size;
    if (maxPx2 < Infinity) {
      const spanMax: number = Math.sqrt(maxPx2 - up2);
      const lo: number = ((half - 0.5 - spanMax) | 0) - 1;
      const hi: number = ((half - 0.5 + spanMax) | 0) + 2;
      if (lo > xStart) xStart = lo;
      if (hi < xEnd) xEnd = hi;
    }
    if (minPx2 > 0 && up2 < minPx2) {
      const spanMin: number = Math.sqrt(minPx2 - up2);
      const holeLo: number = Math.min(xEnd, Math.max(xStart, ((half - 0.5 - spanMin) | 0) + 2));
      const holeHi: number = Math.max(holeLo, Math.min(xEnd, ((half - 0.5 + spanMin) | 0) - 1));
      shadeSpan(y, py2, xStart, holeLo);
      shadeSpan(y, py2, holeHi, xEnd);
    } else {
      shadeSpan(y, py2, xStart, xEnd);
    }
  }
  return out;
}

interface IGrid {
  readonly cells: number;
  readonly lattice: Float32Array;
  readonly first: Int32Array;
  readonly next: Int32Array;
  readonly blend: Float64Array;
}

/** Prepare periodic 2D value-noise lattices and their 1D axis lookup tables. */
function prepareGrids(
  random: () => number,
  size: number,
  pixel: number,
  repeat: number,
  grids: readonly (readonly [cells: number, gain: number])[],
): IGrid[] {
  const half: number = size / 2;
  return grids.map(([cells, gain]: readonly [number, number]): IGrid => {
    const lattice: Float32Array = new Float32Array(cells * cells);
    for (let i: number = 0; i < lattice.length; ++i)
      lattice[i] = (random() - 0.5) * 2 * gain;
    const first: Int32Array = new Int32Array(size);
    const next: Int32Array = new Int32Array(size);
    const blend: Float64Array = new Float64Array(size);
    for (let i: number = 0; i < size; ++i) {
      const u: number = repeat * (pixel * (i + 0.5 - half) / TILE + 0.5);
      const x: number = cells * (u - Math.floor(u));
      const left: number = Math.min(cells - 1, Math.floor(x));
      first[i] = left;
      next[i] = (left + 1) % cells;
      blend[i] = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, x - left);
    }
    return { cells, lattice, first, next, blend };
  });
}

/** Sum bilinear lattice noise for one scanline span, hoisting all row-invariant lookups. */
function accumulateRow(
  grids: readonly IGrid[],
  row: number,
  xStart: number,
  xEnd: number,
  target: Float64Array,
): void {
  for (let x: number = xStart; x < xEnd; ++x) target[x] = 0;
  for (let g: number = 0; g < grids.length; ++g) {
    const grid: IGrid = grids[g]!;
    const cells: number = grid.cells;
    const lattice: Float32Array = grid.lattice;
    const first: Int32Array = grid.first;
    const next: Int32Array = grid.next;
    const blend: Float64Array = grid.blend;
    const low: number = cells * first[row]!;
    const high: number = cells * next[row]!;
    const t: number = blend[row]!;
    const omt: number = 1 - t;
    for (let x: number = xStart; x < xEnd; ++x) {
      const left: number = first[x]!;
      const right: number = next[x]!;
      const s: number = blend[x]!;
      const oms: number = 1 - s;
      target[x] = target[x]! +
        omt * (oms * lattice[low + left]! + s * lattice[low + right]!) +
        t * (oms * lattice[high + left]! + s * lattice[high + right]!);
    }
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (x <= edge0) return 0;
  if (x >= edge1) return 1;
  const t: number = (x - edge0) / (edge1 - edge0);
  return t * t * (3 - 2 * t);
}

/**
 * IEC 61966-2-1 sRGB decode accurate to `< 5e-10` relative error on `[0, 1]`,
 * over 200x finer than the `Float32Array` output precision (`1.19e-7`).
 *
 * Uses a 512-step cubic Taylor table of `u^2.4` for `u = (v + 0.055) / 1.055`:
 * on `[0.09047, 1]`, `|f''''(u) / 24| * (1/1024)^4 <= 1.43e-12` (relative `< 4.6e-10`).
 */
const DECODE_STEPS: number = 512;
const DECODE_INV_STEPS: number = 1 / DECODE_STEPS;
const DECODE_TABLE: Float64Array = ((): Float64Array => {
  const table: Float64Array = new Float64Array(4 * (DECODE_STEPS + 1));
  for (let k: number = 1; k <= DECODE_STEPS; ++k) {
    const u: number = k * DECODE_INV_STEPS;
    const o: number = 4 * k;
    table[o] = AutoMovieGeometryMath.pow(u, 2.4);
    table[o + 1] = 2.4 * AutoMovieGeometryMath.pow(u, 1.4);
    table[o + 2] = 1.68 * AutoMovieGeometryMath.pow(u, 0.4);
    table[o + 3] = 0.224 * AutoMovieGeometryMath.pow(u, -0.6);
  }
  return table;
})();

function decodeSrgbFloat32(value: number): number {
  if (value <= 0.04045) return value / 12.92;
  const u: number = (value + 0.055) / 1.055;
  const k: number = (u * DECODE_STEPS + 0.5) | 0;
  const r: number = u - k * DECODE_INV_STEPS;
  const o: number = k << 2;
  return DECODE_TABLE[o]! + r * (
    DECODE_TABLE[o + 1]! + r * (DECODE_TABLE[o + 2]! + r * DECODE_TABLE[o + 3]!)
  );
}

/** Radius of the iris that the lengths of the source belong to, millimetres. */
const LIMBUS: number = 6.04;

/** Edge of the source's image, millimetres of its eye. */
const TILE: number = 6.04 / 0.165;

/** White of the source under its tissue, sRGB bytes. */
const WHITE: readonly [number, number, number] = [190, 190, 186];
const WHITE_LINEAR: readonly number[] = WHITE.map((channel: number): number => decodeHumanSrgb(channel / 255));
