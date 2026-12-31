import {
  AutoMovieGeometryMath,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type { IAutoMoviePictureExposure } from "@automovie/interface";

/**
 * Measure how bright each subject of a mask stands in a finished picture. A
 * pixel counts for what it shows and for all that owns it, so a crowd is the sum
 * of its members. A subject without a pixel is left out.
 *
 * The luminance weighs the linear channels as ITU-R BT.709 does, whose primaries
 * sRGB shares.
 */
export function measurePictureExposure(
  { picture, colors, mask }: IAutoMoviePictureExposure.IProps,
): IAutoMoviePictureExposure[] {
  const { width, height, pixels } = picture;
  if (colors.width !== width || colors.height !== height || pixels.length !== width * height * 4 ||
      colors.pixels.length !== pixels.length)
    throw new RangeError(
      `The mask pass has ${colors.width} by ${colors.height} pixels and the picture ${width} by ${height}. ` +
        "Draw both at one size.",
    );
  const sums: Map<number, ISum> = new Map(mask.entries.map((
    { color },
  ): [number, ISum] =>
    [Number.parseInt(color.slice(1), 16), { pixels: 0, light: 0, clipped: 0, crushed: 0 }]));
  // Neighbouring pixels mostly have one owner, so the last one is kept.
  let last: number = -1;
  let sum: ISum | undefined;
  for (let i: number = 0; i < pixels.length; i += 4) {
    const color: number = colors.pixels[i]! * 65_536 +
      colors.pixels[i +
      1]! * 256 +
      colors.pixels[i +
      2]!;
    if (color !== last) sum = sums.get(last = color);
    if (sum === undefined) continue;
    const r: number = pixels[i]!;
    const g: number = pixels[i + 1]!;
    const b: number = pixels[i + 2]!;
    ++sum.pixels;
    sum.light +=
      0.2126 * LINEAR[r]! + 0.7152 * LINEAR[g]! + 0.0722 * LINEAR[b]!;
    if (r === 255 || g === 255 || b === 255) ++sum.clipped;
    if (r + g + b === 0) ++sum.crushed;
  }

  interface IOwner {
    readonly id: string;
    parent?: IOwner;
    seen?: number;
    sum?: ISum;
  }
  const owners = new Map<string, IOwner>();
  function node(id: string): IOwner {
    const known = owners.get(id);
    if (known) return known;
    const created: IOwner = { id };
    owners.set(id, created);
    return created;
  }
  // Link once, retaining the last parent of a repeated id. An owner that
  // has no colour of its own still receives every descendant's contribution.
  for (const { id, owner } of mask.entries) {
    const entry = node(id);
    if (owner === null) delete entry.parent;
    else entry.parent = node(owner);
  }
  const totals: Map<string, ISum> = new Map();
  for (const [index, { id, color }] of mask.entries.entries()) {
    const own: ISum = sums.get(Number.parseInt(color.slice(1), 16))!;
    if (own.pixels === 0) continue;
    // Keep the binary64 additions in mask order, including through cycles.
    for (let at = owners.get(id); at && at.seen !== index; at = at.parent) {
      at.seen = index;
      if (!at.sum) {
        at.sum = { pixels: 0, light: 0, clipped: 0, crushed: 0 };
        totals.set(at.id, at.sum);
      }
      at.sum.pixels += own.pixels;
      at.sum.light += own.light;
      at.sum.clipped += own.clipped;
      at.sum.crushed += own.crushed;
    }
  }
  return [...totals]
    .sort(([a], [b]): number => AutoMovieGeometryText.compareCodeUnits(a, b))
    .map((
      [subject, { pixels: count, light, clipped, crushed }],
    ): IAutoMoviePictureExposure => ({
      subject, pixels: count, luminance: Math.min(1, light / count),
      clipped: clipped / count, crushed: crushed / count,
    }));
}

interface ISum {
  pixels: number;
  light: number;
  clipped: number;
  crushed: number;
}

/** Light of each encoded byte, by the sRGB transfer function. */
const LINEAR: readonly number[] = Array.from({ length: 256 }, (
  _,
  byte: number,
): number =>
  AutoMovieGeometryMath.srgbHexToLinearColor(`#${byte.toString(16).padStart(2, "0").repeat(3)}`).r);
