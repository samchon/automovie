import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * Interpolate a brow's middle line and height by its arc length.
 *
 * Ported from `_interpolate` in CharBaby's blender/brow_attachment.py at
 * 047e164d (MIT, Copyright (c) 2026 charbaby contributors): a cubic Hermite
 * curve over normalized arc length, with the derivatives of NumPy's
 * `gradient` for uneven spacing. `brow_layout` there interpolates the height
 * linearly over the same arc.
 *
 * @param stations Sideways distance, height and brow height of each station,
 *   the nose end first.
 * @returns Reader of a fraction of the arc from 0 to 1.
 */
export function interpolateHumanBrowGuide(
  stations: readonly (readonly [lateral: number, height: number, width: number])[],
): (s: number) => [lateral: number, height: number, width: number] {
  const last: number = stations.length - 1;
  const arc: number[] = [0];
  for (let i: number = 1; i <= last; ++i)
    arc.push(arc[i - 1]! + Math.hypot(
      stations[i]![0] - stations[i - 1]![0],
      stations[i]![1] - stations[i - 1]![1],
    ));
  const length: number = arc[last]!;
  // Detect overflow from summing brow chord lengths.
  if (length <= 0 || length === Infinity)
    throw new Error("A brow needs a finite middle line.");
  for (let i: number = 0; i <= last; ++i) arc[i]! /= length;

  function gradient(i: number, axis: 0 | 1): number {
    function slope(from: number): number {
      return (stations[from + 1]![axis] - stations[from]![axis]) /
        (arc[from + 1]! - arc[from]!);
    }
    if (i === 0) return slope(0);
    if (i === last) return slope(last - 1);
    const before: number = arc[i]! - arc[i - 1]!;
    const after: number = arc[i + 1]! - arc[i]!;
    return (after * slope(i - 1) + before * slope(i)) / (before + after);
  }

  return (s: number): [lateral: number, height: number, width: number] => {
    let i: number = 0;
    while (i < last - 1 && arc[i + 1]! <= s) ++i;
    const step: number = arc[i + 1]! - arc[i]!;
    const t: number = AutoMovieGeometryMath.clamp((s - arc[i]!) / step, 0, 1);
    function hermite(axis: 0 | 1): number {
      return (
        (1 + 2 * t) * (1 - t) * (1 - t) * stations[i]![axis] +
        t * (1 - t) * (1 - t) * step * gradient(i, axis) +
        t * t * (3 - 2 * t) * stations[i + 1]![axis] -
        t * t * (1 - t) * step * gradient(i + 1, axis)
      );
    }
    return [
      hermite(0),
      hermite(1),
      (1 - t) * stations[i]![2] + t * stations[i + 1]![2],
    ];
  };
}
