import type { IAutoMovieModelBlade } from "@automovie/interface";

/** Integrate the authored piecewise-linear widths exactly, retaining corners between drawn rows. */
export function foliageBlade(blade: IAutoMovieModelBlade): {
  area: number; profile: IAutoMovieModelBlade.IWidth[];
} {
  const { widths, length, rows } = blade;
  if (!(length > 0 && Number.isInteger(rows) && rows >= 1 && (rows + 1) * 3 <= 0xffffffff &&
    widths.length >= 2 && widths[0]!.at === 0 && widths.at(-1)!.at === 1 &&
    Number.isFinite(length + Math.abs(blade.bend) + Math.abs(blade.twist ?? 0) + Math.abs(blade.cup ?? 0))))
    throw new RangeError("Invalid blade dimensions or missing end widths");
  let area: number = 0;
  for (const [i, { width, at }] of widths.entries()) {
    if (!(width >= 0 && (width > 0 || i === 0 || i === widths.length - 1)))
      throw new RangeError("Only the ends of a blade can be pointed");
    if (!i) continue;
    const left = widths[i - 1]!;
    if (!(at > left.at)) throw new RangeError("Blade width stations must increase");
    area += (at - left.at) * (width + left.width) / 2;
  }
  area *= length;
  if (!(area > 0 && Number.isFinite(area))) throw new RangeError("Blade needs positive finite area");
  const profile: IAutoMovieModelBlade.IWidth[] = [];
  let k: number = 0;
  for (let i: number = 0; i <= rows; ++i) {
    const at = i / rows;
    while (widths[k]!.at < at) profile.push(widths[k++]!);
    const b = widths[k]!;
    if (b.at === at) continue;
    const a = widths[k - 1]!;
    profile.push({ at, width: a.width + (b.width - a.width) * ((at - a.at) / (b.at - a.at)) });
  }
  profile.push(widths.at(-1)!);
  return { area, profile };
}
