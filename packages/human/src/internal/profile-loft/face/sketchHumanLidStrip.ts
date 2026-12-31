import { AutoMovieGeometryMath, AutoMovieGeometryPchip64 } from "@automovie/geometry";

interface IGuide {
  readonly column: number;
  readonly offset: number;
}

/**
 * Place two shared courses on the measured recess boundaries.
 *
 * The first three columns precede the outer skin. Preserve the lash
 * and crease samples, then redistribute the remaining samples between
 * the physical crossings without changing the number of columns.
 */
export function sketchHumanLidStrip(
  offsets: number[],
  distance: (offset: number) => number,
  under: number, lap: number,
) {
  const distances: number[] = [];
  let entry: IGuide | undefined;
  let exit: IGuide | undefined;
  let previous: number = 0;
  let prior: number = 0;
  for (const [i, off] of offsets.entries()) {
    const value: number = distance(off);
    distances.push(value);
    const crossing = (target: number): IGuide => {
      if (value === target) return { column: i + 3, offset: off };
      // One nanometre resolves the position along
      // the guide well inside the skin's physical accuracy.
      const offset = AutoMovieGeometryMath.bracketedRoot((d) => distance(d) - target, previous, off, 1e-6);
      return { column: i + 2 + (offset - previous) / (off - previous), offset };
    };
    if (!entry && prior < under && value >= under) entry = crossing(under);
    if (!exit && prior < lap && value >= lap) exit = crossing(lap);
    prior = value;
    previous = off;
  }
  const last = offsets.length - 1;
  // Retain a failed profile for the caller's anatomical diagnostic.
  if (!entry || !exit || entry.column <= 5 || entry.offset >= exit.offset)
    return { distances, inner: entry?.column ?? -1, outer: exit?.column ?? -1 };
  const inside = 5;
  const outside = exit.offset === offsets[last] ? last : 7;
  const knots = [2, inside, outside];
  const holds = [offsets[2]!, entry.offset, exit.offset];
  if (outside < last) {
    knots.push(last);
    holds.push(offsets[last]!);
  }
  const curve = new AutoMovieGeometryPchip64(knots, holds);
  for (let i = 3; i < last; ++i) {
    const offset: number = curve.at(i);
    if (offset === offsets[i]) continue;
    offsets[i] = offset;
    distances[i] = i === inside ? under : i === outside ? lap : distance(offset);
  }
  return { distances, inner: inside + 3, outer: outside + 3 };
}
