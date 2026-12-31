import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { solveSlides } from "./solveSlides";

/**
 * Fit the displacement left after the stopped slides have moved. Advance to
 * the first bound hit on the way to the least-squares answer. A stopped axis
 * can move again when doing so reduces the remaining squared distance.
 */
export function fitSlides(
  axes: readonly IAutoMovieVector3[],
  wanted: IAutoMovieVector3,
  bounds: readonly IAutoMovieRigRange[],
): { readonly values: readonly number[]; readonly cut: readonly number[]; readonly omitted: number } {
  if (axes.length === 1) {
    const { least, most } = bounds[0]!;
    const axis = axes[0]!;
    const squared = AutoMovieGeometryVector3.dot(axis, axis);
    const goal = squared === 0 ? 0 : AutoMovieGeometryVector3.dot(axis, wanted) / squared;
    const value = Math.max(least, Math.min(most, goal));
    return {
      values: [value], cut: [Math.abs(value - goal)],
      omitted: AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(wanted, axis, least === most ? -value : -goal)),
    };
  }
  const values = bounds.map(({ least, most }) =>
    Math.max(least, Math.min(0, most)),
  );
  let omitted: number | undefined;
  const fixed = new Set<number>();
  const cut = values.map(() => 0);
  for (const [i, { least, most }] of bounds.entries())
    if (least === most) fixed.add(i);
  // At most three independent directions. Guard against revisiting the
  // same face through roundoff at a degenerate corner.
  const visited = new Set<string>();
  for (;;) {
    const face = [...fixed]
      .map((i) => i + (values[i] === bounds[i]!.least ? "-" : "+"))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      .join();
    if (visited.has(face)) break;
    visited.add(face);
    const free: number[] = [];
    let left = wanted;
    for (let i = 0; i < axes.length; ++i)
      if (fixed.has(i)) left = AutoMovieGeometryVector3.addScaled(left, axes[i]!, -values[i]!);
      else free.push(i);
    const goal = free.length
      ? solveSlides(
          free.map((i) => axes[i]!),
          left,
        )
      : [];
    // The first projection spans every available direction. A later bound
    // restricts its reach, but cannot make the axis itself go missing.
    if (omitted === undefined) {
      let residual = left;
      for (const [k, i] of free.entries())
        residual = AutoMovieGeometryVector3.addScaled(residual, axes[i]!, -goal[k]!);
      omitted = AutoMovieGeometryVector3.length(residual);
    }
    let share = 1;
    let stop = -1;
    let edge = 0;
    let target = 0;
    for (const [k, i] of free.entries()) {
      const { least, most } = bounds[i]!;
      const aim = goal[k]!;
      const bound = Math.max(least, Math.min(aim, most));
      if (aim === bound) continue;
      const fraction = (bound - values[i]!) / (aim - values[i]!);
      if (stop < 0 || fraction < share) {
        share = fraction;
        stop = i;
        edge = bound;
        target = aim;
      }
    }
    for (const [k, i] of free.entries()) {
      const value = values[i]!;
      values[i] = stop < 0 ? goal[k]! : value + share * (goal[k]! - value);
    }
    if (stop >= 0) {
      cut[stop] = Math.abs(edge - target);
      values[stop] = edge;
      fixed.add(stop);
      continue;
    }
    if (fixed.size === 0) break;
    for (const i of free) left = AutoMovieGeometryVector3.addScaled(left, axes[i]!, -values[i]!);
    let gain = 16 * Number.EPSILON * AutoMovieGeometryVector3.length(wanted);
    let release = -1;
    for (const i of fixed) {
      const { least, most } = bounds[i]!;
      if (least === most) continue;
      const inward = AutoMovieGeometryVector3.dot(left, axes[i]!) * (values[i] === least ? 1 : -1);
      if (inward > gain) {
        gain = inward;
        release = i;
      }
    }
    if (release < 0) break;
    fixed.delete(release);
    cut[release] = 0;
  }
  return { values, cut, omitted: omitted ?? 0 };
}
