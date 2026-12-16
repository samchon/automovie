import type { IAutoMovieEncodePng } from "@automovie/interface";

import { HUMAN_HAIR_STROKES } from "./HUMAN_HAIR_STROKES";

/**
 * Rasterize the same triangular clumps as the direct guide mesh.
 *
 * Row zero is the root. White sRGB leaves the linear material tint alone.
 * Each 24-texel pitch starts and ends with a one-texel gap. The 256 rows
 * resolve even the shortest 3/4-length stroke in 192 steps. These are
 * comparison resolutions, not a distance policy.
 *
 * Integrate the horizontal overlap at each row midpoint. For a triangle
 * edge this is exact within a texel until the edge crosses its side.
 * Only those crossing cells and the row containing a tip incur quadrature
 * error. Alpha is straight coverage rounded to the nearest byte.
 */
export function humanHairCoverage(): IAutoMovieEncodePng.IProps {
  const width: number = 24 * HUMAN_HAIR_STROKES.length;
  const height: number = 256;
  const pixels: Uint8Array = new Uint8Array(width * height * 4);
  for (const stroke of HUMAN_HAIR_STROKES) {
    const left: number = Math.round(width * stroke.left);
    const right: number = Math.round(width * stroke.right);
    const half: number = (right - left) / 2;
    const rows: number = height * stroke.tip;
    for (let y: number = 0; y < height; ++y) {
      const inset: number = half * Math.min(1, (y + 0.5) / rows);
      for (let x: number = left - 1; x <= right; ++x) {
        const i: number = 4 * (y * width + x);
        const overlap: number = Math.min(x + 1, right - inset) - Math.max(x, left + inset);
        pixels.fill(255, i, i + 3);
        pixels[i + 3] = Math.round(255 * Math.max(0, overlap));
      }
    }
  }
  return { width, height, channels: 4, pixels };
}
