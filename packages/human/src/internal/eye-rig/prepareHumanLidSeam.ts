import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import { matchHumanLidArcs } from "./matchHumanLidArcs";
import { measureHumanLidArc } from "./measureHumanLidArc";

/**
 * Bind the two posterior edges to one blink curve.
 *
 * Both lids approach a shared intermediate arc. Match normalized arc lengths
 * and average paired clearances. A shelf spreads the pairs between the canthi
 * and follows the direction of the canthal chord. An isolated margin blends
 * the two paired points in space by blink height, as the source blends its
 * curves' points. Their angles about the eye's lateral axis have no blend: a
 * margin passing that axis at a canthus turns by half a circle between two
 * neighbours. Extra vertices retain their share of the chord between
 * consecutive pairs.
 *
 * @param margins Upper then lower posterior path, from one canthus to the other.
 * @param points Eye-centred surface samples, updated with angular changes.
 * @param blink Fraction of the opening travelled by the upper lid.
 * @param matched Receives paired vertices of the common blink curve.
 * @param splits Receives the extra vertex, two anchors and chord fraction.
 * @param opening Receives the signed angular opening for the shelf.
 * @param shelf Whether a material shelf joins the pocket to the face.
 * @reference mGear a7dd1292, facial_rigger/eye_rigger.py, midTarget, MIT.
 */
export function prepareHumanLidSeam(
  margins: readonly [readonly number[], readonly number[]],
  points: ReadonlyMap<number, IHumanLidPoint>,
  blink: number,
  matched: Map<number, number>,
  splits: [number, number, number, number][],
  opening: Map<number, number>,
  shelf: boolean = false,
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
  const left: number = points.get(a[0]!)!.latitude;
  const right: number = points.get(a[a.length - 1]!)!.latitude;
  const u: Float64Array = fractions(a);
  const v: Float64Array = fractions(b);
  const pairs: [number, number][] = matchHumanLidArcs(u, v);
  pairs.push([a.length - 1, b.length - 1]);
  const first: IHumanLidPoint = points.get(a[0]!)!;
  const last: IHumanLidPoint = points.get(a.at(-1)!)!;
  opening.set(a[0]!, 0);
  let lastElevation: number = first.elevation;
  let lastPlace: AutoMovieVector3Tuple = first.rest;
  let lastLatitude: number = left;
  let lastOpening: number = 0;
  let previousA: number = 0;
  let previousB: number = 0;
  for (const [i, j] of pairs) {
    if (a[i] !== b[j]) matched.set(b[j]!, a[i]!);
    const p: IHumanLidPoint = points.get(a[i]!)!;
    const q: IHumanLidPoint = points.get(b[j]!)!;
    const fraction: number = (u[i]! + v[j]!) / 2;
    const latitude: number = left + (right - left) * fraction;
    const width: number = p.elevation - q.elevation;
    // A pocket with a shelf surrounds the lateral poles. Read the direction
    // of the spatial canthal chord at each pair.
    const elevation: number = Math.atan2(
      first.rest[1] + fraction * (last.rest[1] - first.rest[1]),
      first.rest[0] + fraction * (last.rest[0] - first.rest[0]),
    );
    const place: AutoMovieVector3Tuple = between(p.rest, q.rest, blink);
    const gap: number = (p.gap + q.gap) / 2;
    for (const [arc, t, start, stop, sign] of [
      [a, u, previousA, i, 1],
      [b, v, previousB, j, -1],
    ] as const) {
      const span: number = t[stop]! - t[start]!;
      for (let k: number = start + 1; k <= stop; ++k) {
        const vertex: number = arc[k]!;
        const point: IHumanLidPoint = points.get(vertex)!;
        const f: number = span > 0 ? (t[k]! - t[start]!) / span : 1;
        if (shelf) {
          point.spread =
            lastLatitude + f * (latitude - lastLatitude) - point.latitude;
          point.turn =
            lastElevation + f * (elevation - lastElevation) - point.elevation;
        } else {
          const [x, y, z]: AutoMovieVector3Tuple = between(lastPlace, place, f);
          point.spread = Math.atan2(z, Math.hypot(x, y)) - point.latitude;
          // Take the shorter way about the axis.
          const turn: number = Math.atan2(y, x) - point.elevation;
          point.turn = turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
        }
        if (k === stop) point.lift = gap - point.gap;
        else splits.push([vertex, arc[start]!, arc[stop]!, f]);
        opening.set(vertex, sign * (lastOpening + f * (width - lastOpening)));
      }
    }
    previousA = i;
    previousB = j;
    lastOpening = width;
    lastElevation = elevation;
    lastLatitude = latitude;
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
