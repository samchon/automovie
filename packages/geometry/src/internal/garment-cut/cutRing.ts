import type { IAutoMovieGarmentDart, IAutoMovieVector2 } from "@automovie/interface";

import type { ICutRun } from "./ICutRun";
import type { ICutStitch } from "./ICutStitch";
import { cutCross } from "./cutCross";
import { cutPoint } from "./cutPoint";
import { cutStation } from "./cutStation";

/** @param corners Receives each vertex at a corner of the piece's drawn outline. */
export function cutRing(
  runs: ReadonlyMap<string, ICutRun>,
  flat: IAutoMovieVector2[],
  panels: string[],
  stitches: ICutStitch[],
  open: [number, number, string][],
  laid: [number, number, string][],
  corners: number[],
  overlaid: (edge: string, at: number) => string | undefined,
  spacing?: number,
  lines: readonly (readonly IAutoMovieVector2[])[] = [],
): number[] {
  const ring: number[] = [];
  const start: number = flat.length;
  for (const run of runs.values()) {
    const { edge, covered, stations, darts, length } = run;
    if (edge.opening === undefined) {
      covered.sort((a: [number, number], b: [number, number]): number => a[0] - b[0]);
      let end: number = 0;
      for (const interval of covered) {
        if (interval[0] !== end) throw new RangeError(`Seam gap or overlap on ${run.panel}.${edge.id}`);
        end = interval[1];
      }
      if (end !== 1) throw new RangeError(`Unsewn edge ${run.panel}.${edge.id}`);
    }
    const bends: IAutoMovieVector2[] = edge.sampled ? [] : edge.points.slice(1, -1);
    const stops: number[] = [...stations.keys()].sort((a: number, b: number): number => a - b);
    let skip: number = 0;
    for (const [i, t] of stops.entries()) {
      if (t < skip) continue;
      const station: { index: number } = stations.get(t)!;
      station.index = t === 1 && ring.length && runs.size === 1 ? start : flat.length;
      if (t === 1) continue;
      const p: IAutoMovieVector2 = t === 0 ? edge.points[0]! : cutStation(edge.points, t * length);
      append(p, run.panel);
      if (t === 0 || bends.some((bend) => Math.hypot(bend.x - p.x, bend.y - p.y) <= 2e-12)) corners.push(station.index);
      const dart: IAutoMovieGarmentDart | undefined = darts.find(
        (item: IAutoMovieGarmentDart): boolean => item.from === t,
      );
      if (dart) {
        skip = dart.to;
        const q: IAutoMovieVector2 = skip === 1 ? edge.points[edge.points.length - 1]! : cutStation(edge.points, skip * length);
        const leg: number = Math.hypot(dart.apex.x - p.x, dart.apex.y - p.y);
        // A line drawn across the dart crosses both legs. Each crossing is a
        // station of both, so the sewn legs still meet vertex to vertex.
        const crossings: number[] = [...cutCross(p, dart.apex, lines), ...cutCross(q, dart.apex, lines), 1]
          .sort((s: number, t: number): number => s - t);
        const shares: number[] = [];
        let from: number = 0;
        for (const to of crossings) {
          if ((to - from) * leg <= 2e-12) continue;
          const count: number = spacing ? Math.ceil((to - from) * leg / spacing) : 1;
          if (count >= 0xffffffff) throw new RangeError("Invalid dart leg");
          for (let j: number = 1; j < count; ++j) shares.push(from + (to - from) * (j / count));
          shares.push(to);
          from = to;
        }
        if (shares.pop() !== 1) throw new RangeError("Invalid dart leg");
        const a: { index: number }[] = [station];
        const b: { index: number }[] = [stations.get(skip)!];
        for (const share of shares)
          a.push({ index: append(cutPoint([p, dart.apex], share), run.panel) });
        const tip: number = append(dart.apex, run.panel);
        for (let j: number = shares.length; j > 0; --j)
          b[j] = { index: append(cutPoint([q, dart.apex], shares[j - 1]!), run.panel) };
        a.push({ index: tip });
        b.push({ index: tip });
        stitches.push({ id: `${run.panel}.${edge.id}.dart.${darts.indexOf(dart)}`, a, b,
          notches: a.map((): null => null) });
      } else if (edge.opening !== undefined) open.push([station.index, station.index + 1, edge.opening]);
      else {
        const overlay: string | undefined = overlaid(edge.id, (t + stops[i + 1]!) / 2);
        if (overlay !== undefined) laid.push([station.index, station.index + 1, overlay]);
      }
    }
  }
  const last: ICutRun | undefined = [...runs.values()].at(-1);
  if (!last || ring.length < 3) throw new RangeError("Insufficient panel corners");
  last.stations.get(1)!.index = start;
  for (const final of [open.at(-1), laid.at(-1)])
    if (final && final[1] === flat.length) final[1] = start;
  return ring;

  function append(p: IAutoMovieVector2, panel: string): number {
    const index: number = flat.length;
    flat.push(p);
    panels.push(panel);
    ring.push(index);
    return index;
  }
}
