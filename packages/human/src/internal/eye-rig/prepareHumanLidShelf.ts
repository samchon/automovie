import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanEyelidRule } from "../head/eyelid/humanEyelidRule";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import { measureHumanLidArc } from "./measureHumanLidArc";

/**
 * Carry each material column from the posterior margin to the skin.
 *
 * Korb, Blackie and McNally (2013), PMID 23086372, observed incomplete
 * contact of the keratinized margins in deliberate blinks. Model this
 * by opening the shelf towards the anterior edge.
 *
 * ESTIMATE. Scale the opening by the projected anterior offset of a
 * rounded margin on a continuous chart, or by the measured radial depth
 * between independent charts so separate strips keep their anterior rims
 * clear at closure. Use the local aperture as its signed fraction of the
 * central opening. Linear ruling in clearance and cylindrical arc length
 * preserves the order of the material samples all the way to the rim. The
 * study does not supply a roll angle or validate this proportional profile.
 *
 * @param points Skin positions and the posterior blink binding.
 * @param columns Vertices grouped by their port angle.
 * @param coordinates Owner, station and port angle per vertex.
 * @param opening Signed opening at each posterior vertex, radians.
 * @param width Opening over the pupil, radians.
 * @param host Vertices on the skin side of the strip.
 * @param anterior Front edge station when the strip and pocket share one chart.
 * @param carry Optional output receiving `[vertex, start, 1 - t]` entries for
 *   interior rows of a separate strip so closure contact offsets carry smoothly
 *   off the posterior margin.
 */
export function prepareHumanLidShelf(
  points: ReadonlyMap<number, IHumanLidPoint>,
  columns: ReadonlyMap<number, number[]>,
  coordinates: ArrayLike<number>,
  opening: ReadonlyMap<number, number>,
  width: number,
  host: ReadonlySet<number>,
  anterior?: number,
  carry?: [vertex: number, start: number, weight: number][],
): void {
  function rest(v: number): AutoMovieVector3Tuple {
    return points.get(v)!.rest;
  }
  // Only a join between distinct charts needs a geometric correspondence.
  function nearest(v: number, candidates: Iterable<number>): number {
    const [x, y, z]: AutoMovieVector3Tuple = rest(v);
    let distance: number = Infinity;
    let index: number = -1;
    for (const k of candidates) {
      const p: AutoMovieVector3Tuple = rest(k);
      const d: number = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2;
      if (d < distance) {
        index = k;
        distance = d;
      }
    }
    if (index < 0) throw new Error("The eyelid strip has no boundary");
    return index;
  }
  // In a continuous chart, a nearest point can belong to the adjacent
  // column near a canthus. Preserve the authored meridian instead.
  const posterior = new Map<number, number>();
  if (anterior !== undefined)
    for (const v of opening.keys()) {
      const phase = coordinates[3 * v + 2]!;
      if (posterior.has(phase))
        throw new Error("Ambiguous posterior lid phase");
      posterior.set(phase, v);
    }
  for (const [phase, row] of columns) {
    row.sort(
      (a: number, b: number): number => coordinates[3 * b + 1]! - coordinates[3 * a + 1]!,
    );
    const start = anterior === undefined
      ? nearest(row[0]!, opening.keys())
      : posterior.get(phase);
    if (start === undefined) throw new Error("Missing posterior lid phase");
    const end: number = nearest(row[row.length - 1]!, host);
    const arc: number[] = [start, ...row, end];
    const lengths: Float64Array = measureHumanLidArc(arc, rest);
    const length: number = lengths[arc.length - 1]!;
    if (length === 0) throw new Error("The lid shelf has no depth");
    const edge = anterior === undefined
      ? 0
      : arc.findIndex((v) => coordinates[3 * v + 1] === anterior);
    if (edge < 0) throw new Error("Missing anterior lid station");
    const first: IHumanLidPoint = points.get(start)!;
    const last: IHumanLidPoint = points.get(end)!;
    const radial: number = Math.hypot(first.rest[0], first.rest[1]);
    const thickness: number = lengths[edge]!;
    const depth: number = edge === 0
      ? last.gap - first.gap
      : Math.max(points.get(arc[edge]!)!.gap - first.gap, thickness / 2);
    // Use the measured strip depth on a separate chart so the upper and lower
    // orbital rims stay clear across the shelf thickness at closure, and the
    // model's anterior offset on a continuous rounded margin. Near either
    // lateral pole bound the angular speed by twice the rate at the equator.
    const angle: number = edge === 0
      ? depth * opening.get(start)! / (width * radial)
      : humanEyelidRule.offset / 1000 * opening.get(start)! /
        (width * Math.max(radial, Math.hypot(...first.rest) / 2));
    for (let i: number = 1; i < arc.length; ++i) {
      const point: IHumanLidPoint = points.get(arc[i]!)!;
      const t: number = lengths[i]! / length;
      // Carry the tarsal margin with a common angular displacement around
      // the globe. Beyond the front edge, interpolate the correction to
      // the existing host constraint by remaining meridian arc length.
      if (edge === 0) {
        point.spread = first.latitude + first.spread - point.latitude;
        point.turn = first.turn;
        point.roll = first.elevation + t * angle - point.elevation;
        // The posterior edge takes the paired clearance. Taper its
        // change to zero at the skin end of the separate strip.
        point.lift =
          first.gap + first.lift + t * (depth -
          first.lift) - point.gap;
        if (carry !== undefined && i < arc.length - 1)
          carry.push([arc[i]!, start, 1 - t]);
        continue;
      }
      // Keep a single shelf chord rigid. On a rounded margin the shelf
      // rows share the posterior latitude at closure. Rule the remainder
      // to the actual orbital skin in angle and radial clearance.
      if (i === arc.length - 1) continue;
      const share: number = i <= edge
        ? 1
        : (length - lengths[i]!) / (length - lengths[edge]!);
      point.turn = share * first.turn;
      if (edge === 1) {
        point.spread = share * first.spread;
        point.lift = share * first.lift;
        continue;
      }
      const f: number = i <= edge ? lengths[i]! / thickness : 1;
      point.spread = share * (first.latitude + first.spread) +
        (1 - share) * last.latitude - point.latitude;
      point.roll = share * (first.elevation + f * angle) +
        (1 - share) * last.elevation - point.elevation;
      point.lift = share * (first.gap + first.lift + f * depth) +
        (1 - share) * last.gap - point.gap;
    }
  }
}
