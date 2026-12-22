import type {
  IAutoMovieGarmentDart, IAutoMovieGarmentEdge, IAutoMovieGarmentPanel, IAutoMovieVector2,
} from "@automovie/interface";

import type { ICutRun } from "./ICutRun";
import { cutLength } from "./cutLength";

/** @param marks Shares of the run at which drawn lines meet it. */
export function cutRun(
  panel: IAutoMovieGarmentPanel,
  edge: IAutoMovieGarmentEdge,
  spacing?: number,
  marks: readonly number[] = [],
): ICutRun {
  const length: number = cutLength(edge.points);
  const darts: IAutoMovieGarmentDart[] = (panel.darts ?? [])
    .filter((dart: IAutoMovieGarmentDart): boolean => dart.edge === edge.id)
    .sort((a: IAutoMovieGarmentDart, b: IAutoMovieGarmentDart): number => a.from - b.from);
  const stations: Map<number, { index: number }> = new Map();
  stations.set(0, { index: -1 });
  stations.set(1, { index: -1 });
  for (const notch of edge.notches ?? []) stations.set(notch.at, { index: -1 });
  if (!spacing || !edge.sampled) {
    let distance: number = 0;
    for (let i: number = 1; i + 1 < edge.points.length; ++i) {
      const a: IAutoMovieVector2 = edge.points[i - 1]!;
      const b: IAutoMovieVector2 = edge.points[i]!;
      distance += Math.hypot(b.x - a.x, b.y - a.y);
      stations.set(distance / length, { index: -1 });
    }
  }
  let previous: number = -1;
  for (const dart of darts) {
    if (dart.from < previous) throw new RangeError(`Overlapping darts on ${edge.id}`);
    stations.set(dart.from, { index: -1 });
    stations.set(dart.to, { index: -1 });
    previous = dart.to;
  }
  for (const mark of marks)
    if (![...stations.keys()].some((t: number): boolean => Math.abs(t - mark) * length <= 2e-12))
      stations.set(mark, { index: -1 });
  if (spacing && edge.opening) {
    let start: number = 0;
    for (const end of [...stations.keys()].sort((a: number, b: number): number => a - b)) {
      const count: number = Math.ceil((end - start) * length / spacing);
      if (count >= 0xffffffff) throw new RangeError("Too many opening stations");
      for (let j: number = 1; j < count; ++j)
        stations.set(start + (end - start) * (j / count), { index: -1 });
      start = end;
    }
  }
  return { panel: panel.id, edge, length, darts, stations, notches: [...(edge.notches ?? [])], covered: [] };
}
