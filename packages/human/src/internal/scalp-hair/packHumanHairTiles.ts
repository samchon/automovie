import type { IHumanHairTile } from "./IHumanHairTile";

/**
 * Pack the pictures of strips into one square image at one texel size.
 *
 * Strips of the same length share a shelf, so a texel shows as much hair on
 * every strip. Shelves are filled from the longest strip on. The texel is the
 * finest that fits. An image that cannot hold a picture of every strip doubles its edge.
 *
 * @reference [GroomLab](https://github.com/thekesslereffect/groomlab): textures packed by
 *   their size in the world. The method alone is taken
 *
 * @param strips Width and length of each strip, metres.
 * @param edge Usual edge of the image, texels.
 * @param gap Empty texels around each picture.
 * @returns Edge of the image, texels, and the place of each strip's picture.
 */
export function packHumanHairTiles(
  strips: readonly { readonly width: number; readonly length: number }[],
  edge: number,
  gap: number,
): { size: number; tiles: IHumanHairTile[] } {
  let size: number = edge;
  const order: readonly number[] = strips.map((_: unknown, i: number): number => i)
    .sort((a: number, b: number): number => strips[b]!.length - strips[a]!.length || a - b);
  let low: number = 0;
  let best: IHumanHairTile[] | null = pack(0);
  while (best === null) {
    size *= 2;
    best = pack(0);
  }
  const widest: number = Math.max(
    1e-6,
    ...strips.map(({ width }): number => width),
  );
  const longest: number = Math.max(
    widest,
    ...strips.map(({ length }): number => length / STRETCH),
  );
  let high: number = size / widest;
  // A finer density that gives no picture a texel more shows nothing more.
  while ((high - low) * longest > 1) {
    const middle: number = (low + high) / 2;
    const tried: IHumanHairTile[] | null = pack(middle);
    if (tried === null) high = middle;
    else {
      low = middle;
      best = tried;
    }
  }
  return { size, tiles: best };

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
