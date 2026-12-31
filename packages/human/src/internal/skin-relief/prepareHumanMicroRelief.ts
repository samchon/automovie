import { HUMAN_SKIN_GRAIN } from "./HUMAN_SKIN_GRAIN";
import type { IHumanMicroRelief } from "./IHumanMicroRelief";
import { drawHumanSkinGrain } from "./drawHumanSkinGrain";
import { grainTexel } from "./grainTexel";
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
  for (let y: number = 0, i: number = 0; y < N; ++y)
    for (let x: number = 0; x < N; ++x, i += 3) {
      const along: number = gain * (height[grainTexel(x + 1, y)]! -
        height[grainTexel(x - 1, y)]!) /
        2;
      const down: number = gain * (height[grainTexel(x, y + 1)]! -
        height[grainTexel(x, y - 1)]!) /
        2;
      const length: number = Math.sqrt(along * along + down * down + 1);
      pixels[i] = Math.round((1 - along / length) * 127.5);
      pixels[i + 1] = Math.round((1 - down / length) * 127.5);
      pixels[i + 2] = Math.round((1 + 1 / length) * 127.5);
    }
  return pixels;
}

/** Mean over a square of `width` pixels around every pixel. */
function average(height: Float32Array, width: number): Float32Array {
  if (width === 1) return height;
  const from: number = -Math.floor(width / 2);
  const rows: Float32Array = new Float32Array(height.length);
  const out: Float32Array = new Float32Array(height.length);
  // The sum moves on by one pixel at a time. It starts anew on each line, so its rounding stays within that line.
  for (let y: number = 0; y < N; ++y) {
    let sum: number = 0;
    for (let i: number = 0; i < width; ++i) sum += height[grainTexel(from + i, y)]!;
    for (let x: number = 0; x < N; ++x) {
      rows[grainTexel(x, y)] = sum / width;
      sum += height[grainTexel(x + from + width, y)]! - height[grainTexel(x + from, y)]!;
    }
  }
  for (let x: number = 0; x < N; ++x) {
    let sum: number = 0;
    for (let i: number = 0; i < width; ++i) sum += rows[grainTexel(x, from + i)]!;
    for (let y: number = 0; y < N; ++y) {
      out[grainTexel(x, y)] = sum / width;
      sum += rows[grainTexel(x, y + from + width)]! - rows[grainTexel(x, y + from)]!;
    }
  }
  return out;
}

/** One pixel of the tile on the skin, metres. */
const PIXEL: number = 0.00005;

/** Edge of the tile on the skin, metres. */
const EDGE: number = N * PIXEL;
