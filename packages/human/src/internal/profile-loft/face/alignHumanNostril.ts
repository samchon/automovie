import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { findRowByPlace } from "../shared-topology/findRowByPlace";

/** Original column addresses of an edited passage at the measured basal bearings. */
export interface IHumanNostrilSketch extends IHumanSkinSketch {
  readonly basalColumns?: readonly number[];
}

/**
 * Locate the measured rays on a replacement basal outline. Its first
 * point can lie anywhere and a long straight span may contain several
 * bearings. Leave the cutter and its source addresses intact.
 *
 * On a reentrant contour a ray may leave and reenter the opening.
 * Retain the first outward crossing. If those crossings skip back over
 * one another, walk the ordered contour from the anterior axis instead.
 */
export function alignHumanNostril(
  profile: readonly AutoMovieVector2Tuple[],
  measured: readonly AutoMovieVector2Tuple[],
): readonly number[] {
  const n = profile.length;
  const crossing = ([a, b]: AutoMovieVector2Tuple): number => {
    let best = Infinity;
    let column = 0;
    for (let i = 0; i < n; ++i) {
      const [x, y] = profile[i]!;
      const [u, v] = profile[(i + 1) % n]!;
      const before = a * y - b * x;
      const after = a * v - b * u;
      if (before > 0 || after <= 0) continue;
      const t = before / (before - after);
      const along = a * (x + t * (u - x)) + b * (y + t * (v - y));
      if (along > 0 && along < best) {
        best = along;
        column = i + t;
      }
    }
    return column;
  };
  const columns = measured.map(crossing);
  const start = columns[0]!;
  columns.push(start + n);
  for (let i = 1; i < columns.length; ++i) {
    if (columns[i]! < start) columns[i]! += n;
    if (columns[i]! > columns[i - 1]!) continue;
    const lengths = [0];
    for (const [k, [x, y]] of profile.entries()) {
      const [u, v] = profile[(k + 1) % n]!;
      lengths.push(lengths[k]! + M.hypot(u - x, v - y));
    }
    const k = Math.floor(start);
    const origin = lengths[k]! + (start - k) * (lengths[k + 1]! - lengths[k]!);
    const total = lengths[n]!;
    for (let j = 1; j < measured.length; ++j) {
      const at = origin + total * j / measured.length;
      columns[j] = at < total ? findRowByPlace(lengths, at) : n + findRowByPlace(lengths, at - total);
    }
    break;
  }
  return columns;
}
