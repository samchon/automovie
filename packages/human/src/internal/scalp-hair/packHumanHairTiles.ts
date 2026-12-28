import type { IHumanHairTile } from "./IHumanHairTile";

/**
 * Pack the pictures of strips into one square image at one texel size.
 *
 * Strips of the same length share a shelf, so a texel shows as much hair on
 * every strip. Shelves are filled from the longest strip on. The texel is the
 * finest that fits. An image that cannot hold a picture of every strip doubles its edge.
 *
 * The areas of the pictures and their gaps bound the density from above. The shelves of each
 * packing then give the density at which they would fill the image.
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
  const around: number = Math.max(0, 2 * gap - 1);
  let [area, rim]: [number, number] = [0, 0];
  let [widest, longest]: [number, number] = [1e-6, 1e-6];
  // Heights are in the texels of a strip's shortened way.
  const heights: Float64Array = Float64Array.from(strips, ({ width, length }): number => {
    const height: number = length / STRETCH;
    area += width * height;
    rim += around * (width + height);
    widest = Math.max(widest, width);
    longest = Math.max(longest, width, height);
    return height;
  });
  const order: readonly number[] = strips.map((_: unknown, i: number): number => i)
    .sort((a: number, b: number): number => heights[b]! - heights[a]! || a - b);
  // At zero density every strip is LEAST x LEAST texels, so the minimum square edge is closed-form.
  const tile: number = LEAST + 2 * gap;
  while (size < tile || Math.ceil(strips.length / Math.floor(size / tile)) * tile > size) size *= 2;

  // The positive root of `area d² + rim d + around² n = size²`, in the form that stays exact for a small area. No density above it
  // fits, because a picture of whole texels loses less than one texel on either axis.
  const room: number = Math.max(0, size * size - around * around * strips.length);
  const full: number = 2 * room / Math.max(1e-12, rim + Math.sqrt(rim * rim + 4 * area * room));
  // A finer density that gives no picture a texel more shows nothing more.
  const texel: number = 1 / longest;
  let best: IPacking | null = null;
  let low: number = 0;
  let high: number = Math.min(full, (size - 2 * gap + 1) / widest);
  // Start inside the area upper bound where realistic shelf slack lands near the optimum.
  let next: number = Math.min(high, (size - 2 * gap) / widest, 0.92 * full);
  let jumped: boolean = false;
  while (high - low > texel) {
    const span: number = high - low;
    const tried: IPacking = pack(next);
    const fits: boolean = tried.height <= size;
    if (fits) [low, best] = [next, tried];
    else high = next;
    const nextSpan: number = high - low;
    const pad: number = low === 0 ? 0.999 * texel : Math.min(0.1 * nextSpan, 2 * texel);
    const inside = (value: number): boolean => value > low + pad && value < high - pad;
    // Jump to the next shelf transition or 2D area-scaled density; bisect whenever a jump fails to shrink the bracket.
    let guess: number | null = null;
    if (!jumped || nextSpan <= 0.55 * span) {
      const scaled: number = tried.height === Infinity
        ? (size - 2 * gap) / widest
        : next * Math.sqrt(size / Math.max(1, tried.height));
      if (fits) {
        if (tried.wrap <= tried.exact && inside(tried.wrap)) guess = tried.wrap;
        else if (inside(scaled)) guess = scaled;
        else if (inside(tried.exact)) guess = tried.exact;
      } else if (tried.height === Infinity) {
        if (inside(scaled)) guess = scaled;
      } else if (inside(tried.unwrap) && (low > 0 || tried.unwrap <= scaled * 1.05)) guess = tried.unwrap;
      else if (inside(scaled)) guess = scaled;
      else if (inside(tried.exact)) guess = tried.exact;
    }
    if (guess !== null) [next, jumped] = [guess, true];
    else [next, jumped] = [(low + high) / 2, false];
  }
  return { size, tiles: (best ?? pack(0)).tiles };

  /** Lay every picture, also beyond the lower edge. */
  function pack(density: number): IPacking {
    const tiles: IHumanHairTile[] = new Array<IHumanHairTile>(strips.length);
    let [x, y, shelf]: [number, number, number] = [0, 0, 0];
    let [shelves, reach]: [number, number] = [0, 0];
    let [shelfCount, shelfWidth]: [number, number] = [0, 0];
    let [wrap, unwrap]: [number, number] = [Infinity, 0];
    for (const i of order) {
      const stripWidth: number = strips[i]!.width;
      const width: number = Math.max(LEAST, Math.floor(density * stripWidth));
      const height: number = Math.max(LEAST, Math.floor(density * heights[i]!));
      if (width + 2 * gap > size) return { tiles, height: Infinity, exact: 0, wrap: Infinity, unwrap: 0 };
      if (x + width + 2 * gap > size) {
        if (shelfCount > 0) {
          wrap = Math.min(wrap, (size - 2 * gap * shelfCount + shelfCount) / Math.max(1e-12, shelfWidth));
          unwrap = Math.max(unwrap, (size - 2 * gap * (shelfCount + 1)) / Math.max(1e-12, shelfWidth + stripWidth));
        }
        x = 0;
        y += shelf;
        shelf = 0;
        shelfCount = 0;
        shelfWidth = 0;
      }
      if (shelf === 0) {
        shelf = height + 2 * gap;
        ++shelves;
        reach += heights[i]!;
      }
      tiles[i] = { x: x + gap, y: y + gap, width, height };
      x += width + 2 * gap;
      ++shelfCount;
      shelfWidth += stripWidth;
    }
    if (shelfCount > 0)
      wrap = Math.min(wrap, (size - 2 * gap * shelfCount + shelfCount) / Math.max(1e-12, shelfWidth));
    return {
      tiles,
      height: y + shelf,
      exact: (size - 2 * gap * shelves) / Math.max(1e-12, reach),
      wrap,
      unwrap,
    };
  }
}

interface IPacking {
  readonly tiles: IHumanHairTile[];
  readonly height: number;
  readonly exact: number;
  readonly wrap: number;
  readonly unwrap: number;
}

/** Fewest texels of a picture on either axis. */
const LEAST: number = 4;

/** A hair changes along its way far less than across it. */
const STRETCH: number = 8;
