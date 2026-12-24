import type { IHumanHairTile } from "./IHumanHairTile";

/**
 * Pack the pictures of strips into one square image at one texel size.
 *
 * Strips of the same length share a shelf, so a texel shows as much hair on
 * every strip. Shelves are filled from the longest strip on. The texel is the
 * finest that fits.
 *
 * @reference GroomLab engine/core/include/groomlab/cards.h at 2a830cf3
 *   (Apache-2.0): textures packed by their size in the world. The method alone is
 *   taken.
 *
 * @param strips Width and length of each strip, metres.
 * @param size Edge of the image, texels.
 * @param gap Empty texels around each picture.
 * @throws {RangeError} When the image cannot hold a picture of every strip.
 */
export function packHumanHairTiles(
  strips: readonly { readonly width: number; readonly length: number }[],
  size: number,
  gap: number,
): IHumanHairTile[] {
  const order: readonly number[] = strips.map((_: unknown, i: number): number => i)
    .sort((a: number, b: number): number => strips[b]!.length - strips[a]!.length || a - b);
  let low: number = 0;
  let best: IHumanHairTile[] | null = pack(0);
  if (best === null)
    throw new RangeError(`${strips.length} strips of hair do not fit ${size} texels.`);
  let high: number = size /
    Math.max(1e-6, ...strips.map(({ width }): number => width));
  for (let step: number = 0; step < 24; ++step) {
    const middle: number = (low + high) / 2;
    const tried: IHumanHairTile[] | null = pack(middle);
    if (tried === null) high = middle;
    else {
      low = middle;
      best = tried;
    }
  }
  return best;

  function pack(density: number): IHumanHairTile[] | null {
    const out: IHumanHairTile[] = new Array<IHumanHairTile>(strips.length);
    let x: number = 0;
    let y: number = 0;
    let shelf: number = 0;
    for (const i of order) {
      const width: number = Math.max(
        LEAST,
        Math.floor(density * strips[i]!.width),
      );
      const height: number = Math.max(
        LEAST,
        Math.floor(density * strips[i]!.length / STRETCH),
      );
      if (width + 2 * gap > size) return null;
      if (x + width + 2 * gap > size) {
        x = 0;
        y += shelf;
        shelf = 0;
      }
      if (shelf === 0) shelf = height + 2 * gap;
      if (y + shelf > size) return null;
      out[i] = { x: x + gap, y: y + gap, width, height };
      x += width + 2 * gap;
    }
    return out;
  }
}

/** Fewest texels of a picture on either axis. */
const LEAST: number = 4;

/** A hair changes along its way far less than across it. */
const STRETCH: number = 8;
