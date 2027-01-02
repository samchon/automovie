import { HUMAN_SKIN_GRAIN } from "./HUMAN_SKIN_GRAIN";
import type { IHumanMicroRelief } from "./IHumanMicroRelief";
import { drawHumanSkinGrain } from "./drawHumanSkinGrain";
import { projectHumanMicroRelief } from "./projectHumanMicroRelief";

const { size: N, furrow: FURROW } = HUMAN_SKIN_GRAIN;

/**
 * Lay the fine furrows and grain of skin over a rest surface as a height
 * in depths of a full furrow, and the share of its hollows.
 *
 * A seamless tile is drawn without any scan or photograph: two nets of broken furrows
 * between irregular islands, four fields of noise and pits with a raised lip, over a
 * square of 51.2 mm at 0.05 mm a pixel. It is projected along the three axes and blended
 * by the fourth power of the normal, so no seam shows and the relief stays on the skin.
 * Both fields are averaged over `texel` so that a coarse image takes nothing it cannot
 * hold.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): ported: the tile and its
 *   projection with every value and the order of the random draws. It stores slopes, cavity
 *   and variance and filters them in the renderer, and here the height is kept, since the
 *   skin bakes one normal image
 *
 * @param texel Texel of the image it is baked into, metres.
 * @param seed Pattern of the person, an unsigned 32-bit integer, or null
 *   when the material gives both the grain and its hollows zero depth.
 * @param draw Read or draw the unfiltered height and cavity for this seed.
 */
export function prepareHumanMicroRelief(
  texel: number,
  seed: number | null,
  draw: typeof drawHumanSkinGrain = drawHumanSkinGrain,
): IHumanMicroRelief {
  if (seed === null)
    return {
      tile: {
        size: N,
        edge: EDGE,
        draw(): Uint8Array {
          // Zero slopes encode the neutral normal (0, 0, 1). Keep the
          // same binding, texel density and bytes as a zero-depth draw.
          const pixels: Uint8Array = new Uint8Array(3 * N * N).fill(128);
          for (let i: number = 2; i < pixels.length; i += 3) pixels[i] = 255;
          return pixels;
        },
      },
      height: (): number => 0,
      cavity: (): number => 0,
    };
  const width: number = Math.max(1, Math.round(texel / PIXEL));
  // An edit can need only the hollows for colour or only the height for wrinkles.
  let tile: ReturnType<typeof drawHumanSkinGrain> | undefined;
  const fields = (): ReturnType<typeof drawHumanSkinGrain> => {
    tile ??= draw(seed);
    return tile;
  };
  let height: Float32Array | undefined;
  let cavity: Float32Array | undefined;
  return {
    tile: { size: N, edge: EDGE, draw: (depth: number): Uint8Array => drawNormals(fields().height, depth / (FURROW * PIXEL)) },
    height(point: readonly number[], normal: readonly number[]): number {
      height ??= average(fields().height, width);
      return projectHumanMicroRelief(height, N, PIXEL, point, normal) / FURROW;
    },
    cavity(point: readonly number[], normal: readonly number[]): number {
      const raw: ReturnType<typeof drawHumanSkinGrain> = fields();
      cavity ??= average(raw.cavity, width);
      return projectHumanMicroRelief(cavity, N, PIXEL, point, normal) - raw.mean;
    },
  };
}

/** Slopes of the tile's height times `gain` as unit normals in bytes. Height and place share the unit of a pixel. */
function drawNormals(height: Float32Array, gain: number): Uint8Array {
  const pixels: Uint8Array = new Uint8Array(3 * height.length);
  const mask: number = N - 1;
  const halfGain: number = gain * 0.5;
  for (let y: number = 0, i: number = 0; y < N; ++y) {
    const row: number = N * y;
    const upRow: number = N * ((y - 1) & mask);
    const dnRow: number = N * ((y + 1) & mask);
    for (let x: number = 0; x < N; ++x, i += 3) {
      const along: number = halfGain * (height[row + ((x + 1) & mask)]! - height[row + ((x - 1) & mask)]!);
      const down: number = halfGain * (height[dnRow + x]! - height[upRow + x]!);
      const invLen: number = 127.5 / Math.sqrt(along * along + down * down + 1);
      pixels[i] = Math.round(127.5 - along * invLen);
      pixels[i + 1] = Math.round(127.5 - down * invLen);
      pixels[i + 2] = Math.round(127.5 + invLen);
    }
  }
  return pixels;
}

/** Mean over a square of `width` pixels around every pixel. */
function average(height: Float32Array, width: number): Float32Array {
  if (width === 1) return height;
  const mask: number = N - 1;
  const from: number = -Math.floor(width / 2);
  const tail: number = from + width;
  const invWidth: number = 1 / width;
  const rows: Float32Array = new Float32Array(height.length);
  const out: Float32Array = new Float32Array(height.length);
  // The sum moves on by one pixel at a time. It starts anew on each line, so its rounding stays within that line.
  for (let y: number = 0; y < N; ++y) {
    const row: number = N * y;
    let sum: number = 0;
    for (let i: number = 0; i < width; ++i) sum += height[row + ((from + i) & mask)]!;
    for (let x: number = 0; x < N; ++x) {
      rows[row + x] = sum * invWidth;
      sum += height[row + ((x + tail) & mask)]! - height[row + ((x + from) & mask)]!;
    }
  }
  for (let x: number = 0; x < N; ++x) {
    let sum: number = 0;
    for (let i: number = 0; i < width; ++i) sum += rows[N * ((from + i) & mask) + x]!;
    for (let y: number = 0; y < N; ++y) {
      out[N * y + x] = sum * invWidth;
      sum += rows[N * ((y + tail) & mask) + x]! - rows[N * ((y + from) & mask) + x]!;
    }
  }
  return out;
}

/** One pixel of the tile on the skin, metres. */
const PIXEL: number = 0.00005;

/** Edge of the tile on the skin, metres. */
const EDGE: number = N * PIXEL;
