import type {
  IAutoMovieGarmentDart,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { ICutRun } from "./ICutRun";
import type { ICutStitch } from "./ICutStitch";
import { cutFree } from "./cutFree";
import { cutLegShares } from "./cutLegShares";
import { cutLegs } from "./cutLegs";
import { cutLength } from "./cutLength";
import { prepareCutStation } from "./prepareCutStation";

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
    const { edge, covered, stations, darts, length, near } = run;
    if (edge.opening === undefined) {
      covered.sort(
        (a: [number, number], b: [number, number]): number => a[0] - b[0],
      );
      let end: number = 0;
      for (const interval of covered) {
        if (interval[0] !== end)
          throw new RangeError(`Seam gap or overlap on ${run.panel}.${edge.id}`);
        end = interval[1];
      }
      if (end !== 1)
        throw new RangeError(`Unsewn edge ${run.panel}.${edge.id}`);
    }
    const bends: IAutoMovieVector2[] = edge.sampled
      ? []
      : edge.points.slice(1, -1);
    const stops: number[] = [...stations.keys()].sort(
      (a: number, b: number): number => a - b,
    );
    const at: (distance: number) => IAutoMovieVector2 = prepareCutStation(edge.points);
    let skip: number = 0;
    for (const [i, t] of stops.entries()) {
      if (t < skip) continue;
      const station: { index: number } = stations.get(t)!;
      station.index =
        t === 1 && ring.length && runs.size === 1 ? start : flat.length;
      if (t === 1) continue;
      const p: IAutoMovieVector2 = at(t * length);
      append(p, run.panel);
      if (
        t === 0 ||
        bends.some((bend) => hypotBinary64(bend.x - p.x, bend.y - p.y) <= near)
      )
        corners.push(station.index);
      const dart: IAutoMovieGarmentDart | undefined = darts.find(
        (item: IAutoMovieGarmentDart): boolean => item.from === t,
      );
      if (dart) {
        skip = dart.to;
        const legs = cutLegs([edge], dart);
        const shares: number[] = cutLegShares(legs, lines, near, spacing);
        const [first, second] = legs.map(({ points }) => {
          const reach: number = cutLength(points);
          const along: (distance: number) => IAutoMovieVector2 = prepareCutStation(points);
          return shares.map((share) => along(share * reach));
        }) as [IAutoMovieVector2[], IAutoMovieVector2[]];
        const a: { index: number }[] = [station];
        const b: { index: number }[] = [stations.get(skip)!];
        for (const point of first) a.push({ index: append(point, run.panel) });
        const tip: number = append(dart.apex, run.panel);
        for (let j: number = second.length; j > 0; --j)
          b[j] = { index: append(second[j - 1]!, run.panel) };
        a.push({ index: tip });
        b.push({ index: tip });
        stitches.push({
          id: `${run.panel}.${edge.id}.dart.${darts.indexOf(dart)}`,
          a,
          b,
          notches: a.map((): null => null),
        });
      } else {
        const middle: number = (t + stops[i + 1]!) / 2;
        const free: string | undefined = cutFree(edge, middle);
        const overlay: string | undefined = overlaid(edge.id, middle);
        if (free !== undefined)
          open.push([station.index, station.index + 1, free]);
        else if (overlay !== undefined)
          laid.push([station.index, station.index + 1, overlay]);
      }
    }
  }
  const last: ICutRun | undefined = [...runs.values()].at(-1);
  if (!last || ring.length < 3)
    throw new RangeError("Insufficient panel corners");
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
