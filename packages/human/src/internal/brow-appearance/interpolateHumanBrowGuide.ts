import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * Interpolate a brow's middle line and height by its arc length.
 *
 * The line is a cubic Hermite curve over normalized arc length, with central
 * derivatives for uneven spacing. The height is linear over the same arc.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the layout of a brow and
 *   its interpolation, ported
 *
 * @param stations Sideways distance, height and brow height of each station,
 *   the nose end first.
 * @returns Reader of a fraction of the arc and its unscaled length.
 */
export function interpolateHumanBrowGuide(
  stations: readonly (readonly [lateral: number, height: number, width: number])[],
): ((s: number) => [number, number, number]) & { readonly span: number } {
  const points: [number, number, number][] = [];
  const arc: number[] = [];
  let span = 0;
  for (const [x, y, width] of stations) {
    const previous = points.at(-1);
    if (previous) {
      if (x === previous[0] && y === previous[1]) {
        if (width !== previous[2])
          throw new Error("Coincident brow stations disagree on width.");
        continue;
      }
      const next = span + AutoMovieGeometryMath.hypot(x - previous[0], y - previous[1]);
      if (!(next > span)) throw new Error("A brow needs a finite middle line.");
      span = next;
    }
    points.push([x, y, width]);
    arc.push(span);
  }
  if (!span || !Number.isFinite(span)) throw new Error("A brow needs a finite middle line.");
  const last = points.length - 1;
  for (let i = 0; i <= last; ++i) {
    arc[i]! /= span;
    if (i && arc[i]! <= arc[i - 1]!) throw new Error("A brow needs distinct arc stations.");
  }
  const pieces: ((t: number) => [number, number, number])[] = [];
  let current = 0;
  return Object.assign(at, { span });

  function at(s: number): [number, number, number] {
    // Sequential reads usually stay in a span or advance one. For a seek,
    // locate the last knot no farther along than the requested place.
    if (s < arc[current]! || s >= arc[current + 1]!) {
      if (current + 1 < last && s >= arc[current + 1]! && s < arc[current + 2]!) ++current;
      else {
        let low = 0;
        let high = last;
        while (low + 1 < high) {
          const mid = (low + high) >>> 1;
          if (arc[mid]! <= s) low = mid;
          else high = mid;
        }
        current = low;
      }
    }
    const start = arc[current]!;
    const step = arc[current + 1]! - start;
    pieces[current] ??= prepare(current, step);
    const piece = pieces[current]!;
    return piece(AutoMovieGeometryMath.clamp((s - start) / step, 0, 1));
  }

  function prepare(i: number, step: number): (t: number) => [number, number, number] {
    const a = points[i]!;
    const b = points[i + 1]!;
    const cubic = (axis: 0 | 1) => AutoMovieGeometryMath.prepareCubicHermiteValue(
      a[axis], gradient(i, axis), b[axis], gradient(i + 1, axis), step,
    );
    const lateral = cubic(0);
    const height = cubic(1);
    return (t) => [lateral(t), height(t), (1 - t) * a[2] + t * b[2]];
  }

  function gradient(i: number, axis: 0 | 1): number {
    function slope(from: number): number {
      return (points[from + 1]![axis] - points[from]![axis]) /
        (arc[from + 1]! - arc[from]!);
    }
    if (i === 0) return slope(0);
    if (i === last) return slope(last - 1);
    const before: number = arc[i]! - arc[i - 1]!;
    const after: number = arc[i + 1]! - arc[i]!;
    return (after * slope(i - 1) + before * slope(i)) / (before + after);
  }
}