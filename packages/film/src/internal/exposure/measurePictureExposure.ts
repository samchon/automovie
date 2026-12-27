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

  const owners: Map<string, string | null> = new Map(mask.entries.map((
    { id, owner },
  ): [string, string | null] =>
    [id, owner]));
  const totals: Map<string, ISum> = new Map();
  for (const { id, color } of mask.entries) {
    const own: ISum = sums.get(Number.parseInt(color.slice(1), 16))!;
    if (own.pixels === 0) continue;
    const met: Set<string> = new Set();
    // An owner that is no entry of the mask still names what it owns.
    for (
      let at: string | null = id;
      at !== null && !met.has(at);
      at = owners.get(at) ?? null
    ) {
      met.add(at);
      const total: ISum = totals.get(at) ??
        { pixels: 0, light: 0, clipped: 0, crushed: 0 };
      totals.set(at, {
        pixels: total.pixels + own.pixels,
        light: total.light + own.light,
        clipped: total.clipped + own.clipped,
        crushed: total.crushed + own.crushed,
      });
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
