import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import { matchHumanLidArcs } from "./matchHumanLidArcs";
import { measureHumanLidArc } from "./measureHumanLidArc";

/**
 * Bind the two posterior edges to one blink curve.
 *
 * Both lids approach a shared intermediate arc. Match normalized arc lengths,
 * average paired clearances and blend the two paired points in space by blink
 * height, as the source blends its curves' points. Their angles about the eye's lateral axis have no blend: a
 * margin passing that axis at a canthus turns by half a circle between two
 * neighbours. Extra vertices retain their share of the chord between
 * consecutive pairs.
 *
 * @param margins Upper then lower posterior path, from one canthus to the other.
 * @param points Eye-centred surface samples, updated with angular changes.
 * @param blink Fraction of the opening travelled by the upper lid.
 * @param matched Receives paired vertices of the common blink curve.
 * @param splits Receives the extra vertex, two anchors and chord fraction.
 * @reference [mGear](https://github.com/mgear-dev/mgear): the target between both lids
 */
export function prepareHumanLidSeam(
  margins: readonly [readonly number[], readonly number[]],
  points: ReadonlyMap<number, IHumanLidPoint>,
  blink: number,
  matched: Map<number, number>,
  splits: [number, number, number, number][],
): void {
  function rest(v: number): AutoMovieVector3Tuple {
    return points.get(v)!.rest;
  }
  function fractions(arc: readonly number[]): Float64Array {
    const path: Float64Array = measureHumanLidArc(arc, rest);
    const length: number = path[path.length - 1]!;
    if (length === 0) throw new Error("The posterior lid has zero length");
    for (let i: number = 0; i < path.length; ++i) path[i]! /= length;
    return path;
  }
  const [a, b]: typeof margins = margins;
  const u: Float64Array = fractions(a);
  const v: Float64Array = fractions(b);
  const pairs: [number, number][] = matchHumanLidArcs(u, v);
  pairs.push([a.length - 1, b.length - 1]);
  let lastPlace: AutoMovieVector3Tuple = rest(a[0]!);
  let previousA: number = 0;
  let previousB: number = 0;
  for (const [i, j] of pairs) {
    if (a[i] !== b[j]) matched.set(b[j]!, a[i]!);
    const p: IHumanLidPoint = points.get(a[i]!)!;
    const q: IHumanLidPoint = points.get(b[j]!)!;
    const place: AutoMovieVector3Tuple = between(p.rest, q.rest, blink);
    const gap: number = (p.gap + q.gap) / 2;
    for (const [arc, t, start, stop] of [
      [a, u, previousA, i],
      [b, v, previousB, j],
    ] as const) {
      const span: number = t[stop]! - t[start]!;
      for (let k: number = start + 1; k <= stop; ++k) {
        const vertex: number = arc[k]!;
        const point: IHumanLidPoint = points.get(vertex)!;
        const f: number = span > 0 ? (t[k]! - t[start]!) / span : 1;
        const [x, y, z]: AutoMovieVector3Tuple = between(lastPlace, place, f);
        point.spread = Math.atan2(z, Math.hypot(x, y)) - point.latitude;
        // Take the shorter way about the axis.
        const turn: number = Math.atan2(y, x) - point.elevation;
        point.turn = turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
        if (k === stop) point.lift = gap - point.gap;
        else splits.push([vertex, arc[start]!, arc[stop]!, f]);
      }
    }
    previousA = i;
    previousB = j;
    lastPlace = place;
  }
}

/** The point at fraction `t` from `a` to `b`. */
function between(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  t: number,
): AutoMovieVector3Tuple {
  return [
    a[0] + t * (b[0] - a[0]),
    a[1] + t * (b[1] - a[1]),
    a[2] + t * (b[2] - a[2]),
  ];
}
