import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import { encodeHumanSrgb } from "../skin-appearance/encodeHumanSrgb";

/**
 * Draw flat ribbons one over the other, whichever way they run.
 *
 * A texel takes the share of its width that a ribbon covers, measured across
 * the ribbon, so a hair thinner than a texel keeps its mass.
 *
 * @param paths Edges of the ribbons, texels: across and down, two edges a row.
 * @param rows Rows of each ribbon.
 * @param order Ribbons from the lowest to the topmost.
 * @param colors Linear red, green and blue of each ribbon.
 * @param width Texels across.
 * @param height Texels down.
 */
export function drawHumanBrowHairs(
  paths: Float64Array,
  rows: number,
  order: readonly number[],
  colors: ArrayLike<number>,
  width: number,
  height: number,
): IHumanHairPicture {
  const cells: Float32Array = new Float32Array(4 * width * height);
  for (const hair of order)
    for (let row: number = 1; row < rows; ++row) {
      const at: number = 4 * (rows * hair + row);
      const x0: number = (paths[at - 4]! + paths[at - 2]!) / 2;
      const y0: number = (paths[at - 3]! + paths[at - 1]!) / 2;
      const x1: number = (paths[at]! + paths[at + 2]!) / 2;
      const y1: number = (paths[at + 1]! + paths[at + 3]!) / 2;
      const h0: number = lengthOf(paths[at - 2]! - paths[at - 4]!, paths[at - 1]! - paths[at - 3]!) /
        2;
      const h1: number = lengthOf(paths[at + 2]! - paths[at]!, paths[at + 3]! - paths[at + 1]!) /
        2;
      const length: number = lengthOf(x1 - x0, y1 - y0);
      if (length === 0) continue;
      const dx: number = (x1 - x0) / length;
      const dy: number = (y1 - y0) / length;
      const reach: number = Math.max(h0, h1) + 1;
      const bottom: number = Math.min(height, Math.max(y0, y1) + reach);
      const right: number = Math.min(width, Math.max(x0, x1) + reach);
      for (
        let v: number = Math.max(0, Math.floor(Math.min(y0, y1) - reach));
        v < bottom;
        ++v
      )
        for (
          let u: number = Math.max(0, Math.floor(Math.min(x0, x1) - reach));
          u < right;
          ++u
        ) {
          const px: number = u + 0.5 - x0;
          const py: number = v + 0.5 - y0;
          const along: number = px * dx + py * dy;
          if (along < 0 || along >= length) continue;
          const across: number = px * dy - py * dx;
          const half: number = h0 + (h1 - h0) * along / length;
          const share: number = Math.min(across + 0.5, half) -
            Math.max(across - 0.5, -half);
          if (share <= 0) continue;
          const cell: number = 4 * (width * v + u);
          for (let c: number = 0; c < 3; ++c)
            cells[cell +
            c]! += share * (colors[3 * hair +
            c]! -
            cells[cell +
            c]!);
          cells[cell + 3]! += share * (1 - cells[cell + 3]!);
        }
    }
  // The mean shade fills the empty texels, so no edge fades to black.
  let mean0: number = 0;
  let mean1: number = 0;
  let mean2: number = 0;
  let mean3: number = 0;
  for (let at: number = 0; at < cells.length; at += 4) {
    mean0 += cells[at]!;
    mean1 += cells[at + 1]!;
    mean2 += cells[at + 2]!;
    mean3 += cells[at + 3]!;
  }
  const denom: number = mean3 || 1;
  const empty0: number = encodeHumanSrgb(mean0 / denom);
  const empty1: number = encodeHumanSrgb(mean1 / denom);
  const empty2: number = encodeHumanSrgb(mean2 / denom);
  const shade: Uint8Array = new Uint8Array(cells.length);
  for (let at: number = 0; at < cells.length; at += 4) {
    const cover: number = cells[at + 3]!;
    if (cover > 0.02) {
      shade[at] = encodeHumanSrgb(cells[at]! / cover);
      shade[at + 1] = encodeHumanSrgb(cells[at + 1]! / cover);
      shade[at + 2] = encodeHumanSrgb(cells[at + 2]! / cover);
    } else {
      shade[at] = empty0;
      shade[at + 1] = empty1;
      shade[at + 2] = empty2;
    }
    shade[at + 3] = Math.round(255 * cover);
  }
  return { width, height, shade };
}

function lengthOf(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}
