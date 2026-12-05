import type { IAutoMovieLoftParameter } from "@automovie/interface";

import { centroid } from "./centroid";

/**
 * Phase of every polygon vertex under a rule.
 *
 * Polar phases are unwrapped and monotone. Sagittal phases lie in `[0, 2π)` and
 * wrap once at the front anchor.
 */
export function phases(
  rule: IAutoMovieLoftParameter.Rule,
  polygon: readonly (readonly [number, number])[],
): number[] {
  const axis: [number, number] = centroid(polygon);
  return rule === "polar"
    ? polar(polygon, axis)
    : anchored(polygon, axis, rule === "sagittal");
}

/** Read unwrapped polar angles about the axis point. */
function polar(
  polygon: readonly (readonly [number, number])[],
  axis: readonly [number, number],
): number[] {
  const out: number[] = [];
  let previous: number | undefined;

  for (const p of polygon) {
    let angle: number = Math.atan2(p[1] - axis[1], p[0] - axis[0]);

    // The first vertex starts in [0, 2pi); each later vertex is unwrapped
    // to the branch nearest its predecessor, so the sequence is continuous.
    if (previous === undefined) {
      if (angle < 0) angle += 2 * Math.PI;
    } else {
      while (angle < previous - Math.PI) angle += 2 * Math.PI;
      while (angle > previous + Math.PI) angle -= 2 * Math.PI;
    }

    out.push(angle);
    previous = angle;
  }
  return out;
}

/**
 * Read arclength phases from the sagittal plane's front crossing.
 *
 * With `halves`, the back crossing pins phase pi and each half maps alone
 * (`sagittal`); otherwise the whole outline maps at once (`arclength`).
 */
function anchored(
  polygon: readonly (readonly [number, number])[],
  axis: readonly [number, number],
  halves: boolean,
): number[] {
  const n: number = polygon.length;

  // Crossings of the plane z = axis z, as fractional edge positions
  // `i + f` on edge (i, i+1), with the crossing's x coordinate.
  const crossings: IAnchoredCrossing[] = [];
  for (let i: number = 0; i < n; i++) {
    const a: readonly [number, number] = polygon[i]!;
    const b: readonly [number, number] = polygon[(i + 1) % n]!;
    const da: number = a[1] - axis[1];
    const db: number = b[1] - axis[1];

    if (da === 0) crossings.push({ at: i, x: a[0] });
    else if (da * db < 0) {
      const f: number = da / (da - db);
      crossings.push({ at: i + f, x: a[0] + f * (b[0] - a[0]) });
    }
  }
  if (crossings.length < 2)
    throw new Error("Sagittal phase needs a section crossing its axis plane");

  // The front anchor is the most forward crossing, the back anchor the
  // most rearward one; inner crossings of a recess are ignored.
  const front: number = crossings.reduce(
    (best: { at: number; x: number }, c: { at: number; x: number }) =>
      c.x > best.x ? c : best,
  ).at;
  const back: number = crossings.reduce(
    (best: { at: number; x: number }, c: { at: number; x: number }) =>
      c.x < best.x ? c : best,
  ).at;

  // Cumulative arclength from vertex 0; a fractional edge position maps
  // linearly onto its edge.
  const cumulative: number[] = [0];
  for (let i: number = 0; i < n; i++) {
    const a: readonly [number, number] = polygon[i]!;
    const b: readonly [number, number] = polygon[(i + 1) % n]!;
    cumulative.push(cumulative[i]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const perimeter: number = cumulative[n]!;
  /** Read a cumulative knot directly, or interpolate inside its edge. */
  function arc(at: number): number {
    const i: number = Math.floor(at);

    // A last-edge crossing can round to the closing knot n. Its arclength
    // is cumulative[n]; interpolating would read the nonexistent knot n + 1,
    // which no exact zero fraction can cancel.
    if (at === i) return cumulative[i]!;
    return cumulative[i]! + (at - i) * (cumulative[i + 1]! - cumulative[i]!);
  }

  /** Measure length from `from` to `to` along the orientation, once round. */
  function lengthBetween(from: number, to: number): number {
    const d: number = arc(to) - arc(from);
    return d >= 0 ? d : d + perimeter;
  }

  // Front-to-back is the +Z half, back-to-front the -Z half. Each half is
  // mapped linearly by arclength onto a phase interval of width pi.
  const firstHalf: number = halves
    ? lengthBetween(front, back)
    : perimeter / 2;
  const secondHalf: number = perimeter - firstHalf;

  const out: number[] = [];
  for (let i: number = 0; i < n; i++) {
    const fromFront: number = lengthBetween(front, i);
    out.push(
      fromFront <= firstHalf
        ? (Math.PI * fromFront) / Math.max(firstHalf, 1e-12)
        : Math.PI +
            (Math.PI * (fromFront - firstHalf)) / Math.max(secondHalf, 1e-12),
    );
  }
  return out;
}

interface IAnchoredCrossing {
  at: number;
  x: number;
}
