import type { IAutoMovieGarmentPanel, IAutoMovieVector2 } from "@automovie/interface";

import { FILM_SITE } from "../film-tolerance/FILM_SITE";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { CUT_MEET } from "./CUT_MEET";
import { cutCross } from "./cutCross";
import { cutLength } from "./cutLength";
import { cutStation } from "./cutStation";

/**
 * Find where a line drawn on a panel meets its stitch loop, as shares of each
 * run's length. Each place becomes a station before the seams are matched, so
 * the run on the other side of a seam receives it too.
 *
 * An end drawn on a curved run lies off the run's sampled chords by up to the
 * site tolerance. Such an end moves onto the loop.
 */
export function cutMarks(
  owner: string,
  points: readonly IAutoMovieVector2[],
  panel: IAutoMovieGarmentPanel,
): { points: IAutoMovieVector2[]; marks: Map<string, number[]> } {
  const marks: Map<string, number[]> = new Map();
  const line: IAutoMovieVector2[] = [...points];
  for (const end of [0, line.length - 1]) {
    let nearest: number = Infinity;
    let place: IAutoMovieVector2 | undefined;
    let run: string = "";
    let share: number = 0;
    for (const edge of panel.edges) {
      const length: number = cutLength(edge.points);
      let distance: number = 0;
      for (let i: number = 1; i < edge.points.length; ++i) {
        const a: IAutoMovieVector2 = edge.points[i - 1]!;
        const b: IAutoMovieVector2 = edge.points[i]!;
        const x: number = b.x - a.x;
        const y: number = b.y - a.y;
        const chord: number = Math.hypot(x, y);
        const p: IAutoMovieVector2 = points[end]!;
        const t: number = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (chord * chord)));
        const gap: number = Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t);
        if (gap < nearest) {
          nearest = gap;
          run = edge.id;
          const at: number = distance + chord * t;
          share = at <= CUT_MEET ? 0 : length - at <= CUT_MEET ? 1 : at / length;
          place = share === 0 ? edge.points[0]!
            : share === 1 ? edge.points[edge.points.length - 1]! : cutStation(edge.points, share * length);
        }
        distance += chord;
      }
    }
    if (nearest > FILM_SITE) continue;
    line[end] = place!;
    mark(run, share);
  }
  const loop: IAutoMovieVector2[] = panel.edges.flatMap((edge) => edge.points.slice(1));
  for (const edge of panel.edges) {
    const length: number = cutLength(edge.points);
    let distance: number = 0;
    for (let i: number = 1; i < edge.points.length; ++i) {
      const a: IAutoMovieVector2 = edge.points[i - 1]!;
      const b: IAutoMovieVector2 = edge.points[i]!;
      const chord: number = Math.hypot(b.x - a.x, b.y - a.y);
      for (const t of cutCross(a, b, [line])) mark(edge.id, (distance + chord * t) / length);
      distance += chord;
    }
  }
  const closed: IAutoMovieVector2[] = [...loop, loop[0]!];
  for (let i: number = 1; i < line.length; ++i) {
    const a: IAutoMovieVector2 = line[i - 1]!;
    const b: IAutoMovieVector2 = line[i]!;
    const stops: number[] = [0, ...cutCross(a, b, [closed]), 1];
    for (let j: number = 1; j < stops.length; ++j) {
      const t: number = (stops[j - 1]! + stops[j]!) / 2;
      if ((stops[j]! - stops[j - 1]!) * Math.hypot(b.x - a.x, b.y - a.y) > CUT_MEET &&
          !pointInPlanarRing({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, loop))
        throw new RangeError(`${owner} leaves piece ${panel.id}`);
    }
  }
  return { points: line, marks };

  function mark(run: string, share: number): void {
    if (share === 0 || share === 1) return;
    for (const dart of panel.darts ?? [])
      if (dart.edge === run && share > dart.from && share < dart.to)
        throw new RangeError(`${owner} meets ${panel.id}.${run} inside a dart's mouth`);
    const known: number[] | undefined = marks.get(run);
    if (known) known.push(share);
    else marks.set(run, [share]);
  }
}
